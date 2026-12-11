const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const {
  parseAvailableTime,
  normalizeAvailableDays,
  syncDoctorSchedule,
} = require("../utils/doctorScheduleSync");

const adminEditableFields = [
  "name",
  "hospital",
  "specialization",
  "qualifications",
  "registrationNumber",
  "registrationCouncil",
  "experience",
  "fee",
  "availableDays",
  "availableTime",
  "city",
  "state",
  "status",
  "abdm",
];
const doctorEditableFields = [
  "name",
  "hospital",
  "specialization",
  "qualifications",
  "registrationNumber",
  "registrationCouncil",
  "experience",
  "fee",
  "city",
  "state",
];

function pickFields(source, fields) {
  const selected = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(source, field)) {
      selected[field] = source[field];
    }
  }
  return selected;
}

// The admin form collects availableDays/availableTime as display text,
// but booking slots come from DoctorSchedule. Reject input that cannot
// be turned into a schedule instead of silently creating a doctor who
// can never be booked. Empty availableDays is allowed: it means the
// doctor intentionally has no working days.
function availabilityInputError(availableDays, availableTime) {
  if (!Array.isArray(availableDays) || availableDays.length === 0) {
    return null;
  }
  if (normalizeAvailableDays(availableDays).length === 0) {
    return "Available days must be day names like Monday, Tuesday.";
  }
  if (!parseAvailableTime(availableTime)) {
    return "Available time must look like 09:00 AM - 05:00 PM";
  }
  return null;
}

// The doctor record is already saved when this runs, so a schedule
// problem is logged instead of failing the request and leaving the
// admin unsure whether the doctor was created.
async function syncScheduleBestEffort(doctor) {
  try {
    const result = await syncDoctorSchedule(doctor);
    if (result.status === "skipped") {
      console.warn(
        "Doctor Schedule Sync Skipped:",
        String(doctor._id),
        result.reason
      );
    }
  } catch (error) {
    console.error("Doctor Schedule Sync Error:", error);
  }
}

// Escape user input before using it in a regex, so characters like
// "." or "(" are searched literally and cannot break or slow the query.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsFilter(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  return {
    $regex: escapeRegex(value.trim().slice(0, 100)),
    $options: "i",
  };
}

function addDoctorSearchFilters(filter, query) {
  const { search, hospital, city, specialization } = query;

  // Partial, case-insensitive matching for every search box, so typing
  // part of a city/hospital/specialization still finds matching doctors.
  const nameFilter = containsFilter(search);
  if (nameFilter) filter.name = nameFilter;

  const hospitalFilter = containsFilter(hospital);
  if (hospitalFilter) filter.hospital = hospitalFilter;

  const cityFilter = containsFilter(city);
  if (cityFilter) filter.city = cityFilter;

  const specializationFilter = containsFilter(specialization);
  if (specializationFilter) filter.specialization = specializationFilter;

  return filter;
}

// ==========================
// Add Doctor
// ==========================
const addDoctor = async (req, res) => {
  try {
    const {
      name,
      hospital,
      specialization,
      experience,
      fee,
      availableDays,
      availableTime,
      city,
      state,
    } = req.body;

    const availabilityError = availabilityInputError(
      availableDays,
      availableTime
    );
    if (availabilityError) {
      return res.status(400).json({
        success: false,
        message: availabilityError,
      });
    }

    const doctor = await Doctor.create({
      name,
      hospital,
      specialization,
      experience,
      fee,
      availableDays,
      availableTime,
      city,
      state,
    });

    await syncScheduleBestEffort(doctor);

    res.status(201).json({
      success: true,
      message: "Doctor added successfully",
      doctor,
    });
  } catch (error) {
    console.error("Add Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Get Doctors (Search + Filter)
// ==========================
const getDoctors = async (req, res) => {
  try {
    const approvedApplicationIds = await DoctorApplication.distinct("_id", {
      status: "approved",
    });
    const filter = addDoctorSearchFilters(
      {
      status: "Available",
        isVerified: true,
        $or: [
          { applicationId: null },
          { applicationId: { $in: approvedApplicationIds } },
        ],
      },
      req.query
    );

    const doctors = await Doctor.find(filter);

    res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });

  } catch (error) {
    console.error("Get Doctors Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Get Single Doctor
// ==========================
const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor || doctor.isVerified !== true) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (doctor.applicationId) {
      const application = await DoctorApplication.findById(
        doctor.applicationId
      );
      if (!application || application.status !== "approved") {
        return res.status(404).json({
          success: false,
          message: "Doctor not found",
        });
      }
    }

    res.status(200).json({
      success: true,
      doctor,
    });

  } catch (error) {
    console.error("Get Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getUnverifiedDoctors = async (req, res) => {
  try {
    const filter = addDoctorSearchFilters(
      { isVerified: { $ne: true } },
      req.query
    );
    const doctors = await Doctor.find(filter);

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (error) {
    console.error("Get Unverified Doctors Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getAdminDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    console.error("Get Admin Doctor Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getOwnDoctorProfile = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "No Doctor profile is linked to this account.",
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    console.error("Get Own Doctor Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getDoctorForManagement = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (
      req.user.role === "doctor" &&
      String(doctor.userId) !== String(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only manage your own Doctor profile.",
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    console.error("Get Doctor For Management Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const setDoctorVerificationStatus = async (req, res) => {
  try {
    const { isVerified } = req.body || {};
    if (typeof isVerified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isVerified must be a boolean.",
      });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (isVerified && doctor.applicationId) {
      const application = await DoctorApplication.findById(
        doctor.applicationId
      );
      if (!application || application.status !== "approved") {
        return res.status(409).json({
          success: false,
          message: "Only doctors with approved applications can be verified.",
        });
      }
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { isVerified },
      {
        new: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: isVerified
        ? "Doctor verified successfully."
        : "Doctor marked as unverified.",
      doctor: updatedDoctor,
    });
  } catch (error) {
    console.error("Set Doctor Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Update Doctor
// ==========================
const updateDoctor = async (req, res) => {
  try {
    const existingDoctor = await Doctor.findById(req.params.id);
    if (!existingDoctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (
      req.user.role === "doctor" &&
      String(existingDoctor.userId) !== String(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own Doctor profile.",
      });
    }

    const editableFields =
      req.user.role === "admin" ? adminEditableFields : doctorEditableFields;
    const updates = pickFields(req.body || {}, editableFields);

    // Only an admin availability edit re-syncs the schedule, so editing
    // other fields never overwrites a schedule the doctor tuned on the
    // self-service schedule page.
    const availabilityChanged =
      req.user.role === "admin" &&
      (Object.prototype.hasOwnProperty.call(updates, "availableDays") ||
        Object.prototype.hasOwnProperty.call(updates, "availableTime"));

    if (availabilityChanged) {
      const availabilityError = availabilityInputError(
        Object.prototype.hasOwnProperty.call(updates, "availableDays")
          ? updates.availableDays
          : existingDoctor.availableDays,
        Object.prototype.hasOwnProperty.call(updates, "availableTime")
          ? updates.availableTime
          : existingDoctor.availableTime
      );
      if (availabilityError) {
        return res.status(400).json({
          success: false,
          message: availabilityError,
        });
      }
    }

    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (availabilityChanged) {
      await syncScheduleBestEffort(doctor);
    }

    res.status(200).json({
      success: true,
      message: "Doctor updated successfully",
      doctor,
    });

  } catch (error) {
    console.error("Update Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Delete Doctor
// ==========================
const deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    await doctor.deleteOne();

    res.status(200).json({
      success: true,
      message: "Doctor deleted successfully",
    });

  } catch (error) {
    console.error("Delete Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Exports
// ==========================
module.exports = {
  addDoctor,
  getDoctors,
  getDoctorById,
  getUnverifiedDoctors,
  getAdminDoctorById,
  getOwnDoctorProfile,
  getDoctorForManagement,
  setDoctorVerificationStatus,
  updateDoctor,
  deleteDoctor,
};