const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const Medicine = require("../models/Medicine");
const {
  doctorCanAccessPrescription,
  findAbdmAuthorizedHealthRecord,
} = require("../utils/doctorPatientAuthorization");
const { createNotification } = require("./notificationController");
const { formatDoctorName } = require("../utils/doctorName");

const medicineFields = [
  "medicineName",
  "dosage",
  "timing",
  "frequency",
  "duration",
  "instructions",
  "startDate",
  "endDate",
  "notes",
];
const validStatuses = new Set(["active", "completed", "discontinued"]);

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function validatePrescription(body) {
  const requiredTextFields = [
    ["medicineName", 150],
    ["dosage", 120],
    ["frequency", 120],
    ["duration", 120],
  ];
  for (const [field, maxLength] of requiredTextFields) {
    if (
      typeof body[field] !== "string" ||
      !body[field].trim() ||
      body[field].trim().length > maxLength
    ) {
      return `${field} is required and must be ${maxLength} characters or fewer.`;
    }
  }
  if (
    !isValidDate(body.startDate) ||
    !isValidDate(body.endDate) ||
    body.endDate < body.startDate
  ) {
    return "Provide valid start and end dates; end date must be on or after start date.";
  }
  if (
    body.instructions !== undefined &&
    (typeof body.instructions !== "string" || body.instructions.length > 2000)
  ) {
    return "Instructions must be 2000 characters or fewer.";
  }
  return null;
}

function prescriptionFields(body) {
  return Object.fromEntries(
    medicineFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [
        field,
        typeof body[field] === "string" ? body[field].trim() : body[field],
      ])
  );
}

function invalidMedicineId(id) {
  return !mongoose.isValidObjectId(id);
}

function handleValidationError(error, res) {
  if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.name === "StrictModeError"
  ) {
    return res.status(400).json({
      success: false,
      message: "Medicine or prescription details are invalid.",
    });
  }
  console.error("Medicine API Error:", error);
  return res.status(500).json({ success: false, message: "Server Error" });
}

async function getVerifiedDoctor(userId) {
  const doctor = await Doctor.findOne({ userId });
  return doctor?.isVerified === true ? doctor : null;
}

const addMedicine = async (req, res) => {
  try {
    const body = req.body || {};
    const medicine = await Medicine.create({
      patient: req.user.id,
      ...prescriptionFields(body),
      authorizationMethod: "patient",
      status: "active",
    });

    return res.status(201).json({
      success: true,
      message: "Medicine added successfully",
      medicine,
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const createPrescription = async (req, res) => {
  try {
    const body = req.body || {};
    const validationMessage = validatePrescription(body);
    if (validationMessage) {
      return res.status(400).json({
        success: false,
        message: validationMessage,
      });
    }
    if (!mongoose.isValidObjectId(body.patientId)) {
      return res.status(400).json({
        success: false,
        message: "A valid patientId is required.",
      });
    }
    if (
      body.appointmentId !== undefined &&
      !mongoose.isValidObjectId(body.appointmentId)
    ) {
      return res.status(400).json({
        success: false,
        message: "appointmentId must be a valid appointment ID.",
      });
    }

    const doctor = await getVerifiedDoctor(req.user.id);
    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Only a verified doctor can issue prescriptions.",
      });
    }

    const appointmentFilter = {
      patient: body.patientId,
      doctor: doctor._id,
      status: "Confirmed",
    };
    if (body.appointmentId) appointmentFilter._id = body.appointmentId;
    const appointment = await Appointment.findOne(appointmentFilter);
    const abdmAuthorizationRecord = appointment
      ? null
      : await findAbdmAuthorizedHealthRecord(body.patientId, doctor);
    if (!appointment && !abdmAuthorizationRecord) {
      return res.status(403).json({
        success: false,
        message:
          "A confirmed appointment or valid applicable ABDM consent is required.",
      });
    }

    const medicine = await Medicine.create({
      patient: body.patientId,
      prescribedBy: doctor._id,
      appointment: appointment?._id || null,
      abdmAuthorizationRecord: abdmAuthorizationRecord?._id || null,
      authorizationMethod: appointment
        ? "appointment"
        : "abdm",
      ...prescriptionFields(body),
      status: "active",
    });
    void createNotification({
      user: body.patientId,
      type: "prescription",
      title: "New prescription",
      body: `${formatDoctorName(doctor.name)} issued a prescription for ${medicine.medicineName}.`,
      refId: medicine._id,
    });

    return res.status(201).json({
      success: true,
      message: "Prescription issued successfully.",
      medicine,
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const getMyMedicines = async (req, res) => {
  try {
    const medicines = await Medicine.find({ patient: req.user.id })
      .populate("prescribedBy", "name specialization hospital")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const getMyPrescriptions = async (req, res) => {
  try {
    const doctor = await getVerifiedDoctor(req.user.id);
    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "A verified doctor profile is required.",
      });
    }

    const prescriptions = await Medicine.find({ prescribedBy: doctor._id })
      .populate("patient", "name")
      .sort({ createdAt: -1 });
    const accessible = await Promise.all(
      prescriptions.map(async (medicine) =>
        (medicine.patient &&
        (await doctorCanAccessPrescription(medicine, doctor)))
          ? medicine
          : null
      )
    );
    const medicines = accessible.filter(Boolean);
    return res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const getMedicineById = async (req, res) => {
  try {
    if (invalidMedicineId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is invalid.",
      });
    }
    const medicine = await Medicine.findById(req.params.id)
      .populate("prescribedBy", "name specialization hospital")
      .populate("patient", "name");
    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    if (req.user.role === "patient") {
      if (medicine.patient._id.toString() !== req.user.id) {
        return res.status(404).json({
          success: false,
          message: "Medicine not found",
        });
      }
    } else {
      const doctor = await getVerifiedDoctor(req.user.id);
      if (
        !doctor ||
        !medicine.prescribedBy ||
        medicine.prescribedBy._id.toString() !== doctor._id.toString() ||
        !(await doctorCanAccessPrescription(medicine, doctor))
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to view this prescription.",
        });
      }
    }

    return res.status(200).json({ success: true, medicine });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const updateMedicine = async (req, res) => {
  try {
    if (invalidMedicineId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is invalid.",
      });
    }
    const medicine = await Medicine.findOne({
      _id: req.params.id,
      patient: req.user.id,
    });
    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }
    if (medicine.prescribedBy) {
      return res.status(403).json({
        success: false,
        message:
          "Doctor-issued prescription details cannot be modified by patients.",
      });
    }

    const fields = prescriptionFields(req.body || {});
    for (const [field, value] of Object.entries(fields)) {
      medicine[field] = value;
    }
    await medicine.save();
    return res.status(200).json({
      success: true,
      message: "Medicine updated successfully",
      medicine,
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const updateMedicineStatus = async (req, res) => {
  try {
    if (invalidMedicineId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is invalid.",
      });
    }
    if (!validStatuses.has(req.body?.status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active, completed, or discontinued.",
      });
    }
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    if (req.user.role === "patient") {
      if (medicine.patient.toString() !== req.user.id) {
        return res.status(404).json({
          success: false,
          message: "Medicine not found",
        });
      }
    } else {
      const doctor = await getVerifiedDoctor(req.user.id);
      if (
        !doctor ||
        !medicine.prescribedBy ||
        medicine.prescribedBy.toString() !== doctor._id.toString() ||
        !(await doctorCanAccessPrescription(medicine, doctor))
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to update this prescription.",
        });
      }
    }

    medicine.status = req.body.status;
    await medicine.save();
    return res.status(200).json({
      success: true,
      message: "Medicine status updated successfully.",
      medicine,
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

const deleteMedicine = async (req, res) => {
  try {
    if (invalidMedicineId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is invalid.",
      });
    }
    const medicine = await Medicine.findOne({
      _id: req.params.id,
      patient: req.user.id,
    });
    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }
    if (medicine.prescribedBy) {
      return res.status(403).json({
        success: false,
        message: "Doctor-issued prescriptions cannot be deleted by patients.",
      });
    }
    await medicine.deleteOne();
    return res.status(200).json({
      success: true,
      message: "Medicine deleted successfully",
    });
  } catch (error) {
    return handleValidationError(error, res);
  }
};

module.exports = {
  addMedicine,
  createPrescription,
  deleteMedicine,
  getMedicineById,
  getMyMedicines,
  getMyPrescriptions,
  updateMedicine,
  updateMedicineStatus,
};
