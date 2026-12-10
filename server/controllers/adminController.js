const mongoose = require("mongoose");
const AdminAudit = require("../models/AdminAudit");
const AbdmAudit = require("../models/AbdmAudit");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const AbdmScanPay = require("../models/AbdmScanPay");
const AbdmScanRegister = require("../models/AbdmScanRegister");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const Emergency = require("../models/Emergency");
const MedicineCatalog = require("../models/MedicineCatalog");
const Telemedicine = require("../models/Telemedicine");
const User = require("../models/User");
const appointmentController = require("./appointmentController");
const doctorController = require("./doctorController");
const doctorApplicationController = require("./doctorApplicationController");
const emergencyController = require("./emergencyController");
const telemedicineController = require("./telemedicineController");

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function pagination(query) {
  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);
  return {
    page: Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1,
    limit:
      Number.isSafeInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE,
  };
}

async function paginatedResponse(model, filter, query, options = {}) {
  const { page, limit } = pagination(query);
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .select(options.select || "")
      .sort(options.sort || { createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(options.populate || [])
      .lean(),
    model.countDocuments(filter),
  ]);
  return {
    items,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

function searchRegex(query) {
  const search = typeof query.search === "string" ? query.search.trim() : "";
  return search ? new RegExp(escapeRegex(search.slice(0, 100)), "i") : null;
}

function parseBoolean(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

async function getOverview(_req, res) {
  try {
    const [
      patients,
      doctors,
      verifiedDoctors,
      pendingApplications,
      appointments,
      emergencies,
      telemedicine,
      catalogMedicines,
      activePrescriptions,
      appointmentStatuses,
    ] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      Doctor.countDocuments(),
      Doctor.countDocuments({ isVerified: true }),
      DoctorApplication.countDocuments({ status: "pending" }),
      Appointment.countDocuments(),
      Emergency.countDocuments(),
      Telemedicine.countDocuments(),
      MedicineCatalog.countDocuments(),
      require("../models/Medicine").countDocuments({
        prescribedBy: { $ne: null },
        status: "active",
      }),
      Appointment.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        patients,
        doctors,
        verifiedDoctors,
        pendingApplications,
        appointments,
        emergencies,
        telemedicine,
        catalogMedicines,
        activePrescriptions,
        appointmentStatuses: Object.fromEntries(
          appointmentStatuses.map(({ _id, count }) => [_id, count])
        ),
      },
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load administrator statistics.",
    });
  }
}

async function getPatients(req, res) {
  try {
    const search = searchRegex(req.query);
    const filter = { role: "patient" };
    if (search) {
      filter.$or = [{ name: search }, { email: search }];
    }
    const result = await paginatedResponse(
      User,
      filter,
      req.query,
      {
        select: "name email role authProvider createdAt",
        sort: { createdAt: -1 },
      }
    );
    return res.status(200).json({ success: true, patients: result.items, pagination: result });
  } catch (error) {
    console.error("Admin patient list error:", error);
    return res.status(500).json({ success: false, message: "Failed to load patients." });
  }
}

async function getDoctors(req, res) {
  try {
    const search = searchRegex(req.query);
    const filter = {};
    const isVerified = parseBoolean(req.query.verified);
    if (isVerified !== null) filter.isVerified = isVerified;
    if (search) {
      filter.$or = [
        { name: search },
        { specialization: search },
        { hospital: search },
        { registrationNumber: search },
      ];
    }
    const result = await paginatedResponse(
      Doctor,
      filter,
      req.query,
      {
        select:
          "name specialization qualifications registrationNumber registrationCouncil hospital experience fee city state status isVerified userId applicationId createdAt",
        populate: [{ path: "userId", select: "name email" }],
        sort: { createdAt: -1 },
      }
    );
    return res.status(200).json({ success: true, doctors: result.items, pagination: result });
  } catch (error) {
    console.error("Admin doctor list error:", error);
    return res.status(500).json({ success: false, message: "Failed to load doctors." });
  }
}

async function getApplications(req, res) {
  try {
    const filter = {};
    const status = ["pending", "approved", "rejected"].includes(req.query.status)
      ? req.query.status
      : null;
    if (status) filter.status = status;
    const search = searchRegex(req.query);
    if (search) {
      const users = await User.find({
        role: { $in: ["patient", "doctor"] },
        $or: [{ name: search }, { email: search }],
      }).select("_id");
      filter.$or = [
        { name: search },
        { specialization: search },
        { registrationNumber: search },
        { userId: { $in: users.map((user) => user._id) } },
      ];
    }
    const result = await paginatedResponse(
      DoctorApplication,
      filter,
      req.query,
      {
        select:
          "userId name specialization qualifications experience hospital registrationNumber registrationCouncil fee availableDays availableTime city state status createdAt",
        populate: [{ path: "userId", select: "name email role" }],
      }
    );
    return res.status(200).json({
      success: true,
      applications: result.items,
      pagination: result,
    });
  } catch (error) {
    console.error("Admin application list error:", error);
    return res.status(500).json({ success: false, message: "Failed to load applications." });
  }
}

async function getAppointments(req, res) {
  try {
    const filter = {};
    if (["Pending", "Confirmed", "Cancelled"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const search = searchRegex(req.query);
    if (search) {
      const [patients, doctors] = await Promise.all([
        User.find({ role: "patient", name: search }).select("_id"),
        Doctor.find({
          $or: [{ name: search }, { hospital: search }],
        }).select("_id"),
      ]);
      filter.$or = [
        { hospital: search },
        { patient: { $in: patients.map(({ _id }) => _id) } },
        { doctor: { $in: doctors.map(({ _id }) => _id) } },
      ];
    }
    const result = await paginatedResponse(
      Appointment,
      filter,
      req.query,
      {
        select: "patient doctor hospital date time status createdAt",
        populate: [
          { path: "patient", select: "name email" },
          {
            path: "doctor",
            select: "name specialization hospital isVerified",
          },
        ],
        sort: { date: -1, time: -1 },
      }
    );
    return res.status(200).json({
      success: true,
      appointments: result.items,
      pagination: result,
    });
  } catch (error) {
    console.error("Admin appointment list error:", error);
    return res.status(500).json({ success: false, message: "Failed to load appointments." });
  }
}

async function getEmergencies(req, res) {
  try {
    const filter = {};
    if (typeof req.query.type === "string" && req.query.type.trim()) {
      filter.type = req.query.type.trim();
    }
    const search = searchRegex(req.query);
    if (search) {
      filter.$or = [
        { serviceName: search },
        { phoneNumber: search },
        { city: search },
        { state: search },
      ];
    }
    const result = await paginatedResponse(Emergency, filter, req.query);
    return res.status(200).json({
      success: true,
      emergencies: result.items,
      pagination: result,
    });
  } catch (error) {
    console.error("Admin emergency list error:", error);
    return res.status(500).json({ success: false, message: "Failed to load emergency directory." });
  }
}

async function getTelemedicine(req, res) {
  try {
    const filter = {};
    if (["Scheduled", "Completed", "Cancelled"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const search = searchRegex(req.query);
    if (search) {
      filter.$or = [
        { doctorName: search },
        { doctorSpecialization: search },
        { patientName: search },
      ];
    }
    const result = await paginatedResponse(Telemedicine, filter, req.query);
    return res.status(200).json({
      success: true,
      meetings: result.items,
      pagination: result,
    });
  } catch (error) {
    console.error("Admin telemedicine list error:", error);
    return res.status(500).json({ success: false, message: "Failed to load telemedicine meetings." });
  }
}

async function getMedicineCatalog(req, res) {
  try {
    const filter = {};
    const active = parseBoolean(req.query.active);
    if (active !== null) filter.active = active;
    const search = searchRegex(req.query);
    if (search) {
      filter.$or = [
        { name: search },
        { genericName: search },
        { form: search },
        { manufacturer: search },
      ];
    }
    const result = await paginatedResponse(
      MedicineCatalog,
      filter,
      req.query
    );
    return res.status(200).json({
      success: true,
      medicines: result.items,
      pagination: result,
    });
  } catch (error) {
    console.error("Admin medicine catalog error:", error);
    return res.status(500).json({ success: false, message: "Failed to load medicine directory." });
  }
}

async function getAbdmStatus(_req, res) {
  try {
    const [
      auditEvents,
      recordShares,
      scanPayments,
      scanRegistrations,
    ] = await Promise.all([
      AbdmAudit.countDocuments(),
      AbdmRecordShare.countDocuments(),
      AbdmScanPay.countDocuments(),
      AbdmScanRegister.countDocuments(),
    ]);
    return res.status(200).json({
      success: true,
      status: {
        environment: process.env.ABDM_ENV || "sandbox",
        gatewayConfigured: Boolean(
          process.env.ABDM_CLIENT_ID && process.env.ABDM_CLIENT_SECRET
        ),
        callbackConfigured: Boolean(process.env.ABDM_CALLBACK_URL),
        hipConfigured: Boolean(process.env.ABDM_HIP_ID),
        hiuConfigured: Boolean(process.env.ABDM_HIU_ID),
        counts: { auditEvents, recordShares, scanPayments, scanRegistrations },
      },
    });
  } catch (error) {
    console.error("Admin ABDM status error:", error);
    return res.status(500).json({ success: false, message: "Failed to load ABDM status." });
  }
}

async function getActivity(req, res) {
  try {
    const filter = {};
    const search = searchRegex(req.query);
    if (search) {
      const admins = await User.find({
        role: "admin",
        $or: [{ name: search }, { email: search }],
      }).select("_id");
      filter.$or = [
        { action: search },
        { resource: search },
        { resourceId: search },
        { actor: { $in: admins.map((user) => user._id) } },
      ];
    }
    const result = await paginatedResponse(
      AdminAudit,
      filter,
      req.query,
      {
        populate: [{ path: "actor", select: "name email" }],
        sort: { createdAt: -1 },
      }
    );
    return res.status(200).json({
      success: true,
      activity: result.items,
      pagination: result,
    });
  } catch (error) {
    console.error("Admin activity log error:", error);
    return res.status(500).json({ success: false, message: "Failed to load admin activity." });
  }
}

async function createMedicineCatalogEntry(req, res) {
  try {
    const { name, genericName, form, strength, manufacturer, active } =
      req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Medicine name is required.",
      });
    }
    const medicine = await MedicineCatalog.create({
      name,
      genericName,
      form,
      strength,
      manufacturer,
      ...(typeof active === "boolean" ? { active } : {}),
    });
    return res.status(201).json({ success: true, medicine });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A medicine with this name and strength already exists.",
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error("Create medicine catalog entry error:", error);
    return res.status(500).json({ success: false, message: "Failed to add medicine." });
  }
}

async function updateMedicineCatalogEntry(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Medicine ID is invalid." });
    }
    const allowedFields = [
      "name",
      "genericName",
      "form",
      "strength",
      "manufacturer",
      "active",
    ];
    const updates = Object.fromEntries(
      allowedFields
        .filter((field) => Object.hasOwn(req.body || {}, field))
        .map((field) => [field, req.body[field]])
    );
    const medicine = await MedicineCatalog.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!medicine) {
      return res.status(404).json({ success: false, message: "Medicine not found." });
    }
    return res.status(200).json({ success: true, medicine });
  } catch (error) {
    if (error.code === 11000 || error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Medicine details are invalid." });
    }
    console.error("Update medicine catalog entry error:", error);
    return res.status(500).json({ success: false, message: "Failed to update medicine." });
  }
}

async function deleteMedicineCatalogEntry(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Medicine ID is invalid." });
    }
    const medicine = await MedicineCatalog.findByIdAndDelete(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: "Medicine not found." });
    }
    return res.status(200).json({ success: true, message: "Medicine removed from directory." });
  } catch (error) {
    console.error("Delete medicine catalog entry error:", error);
    return res.status(500).json({ success: false, message: "Failed to remove medicine." });
  }
}

function auditAdminMutation(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    return next();
  }
  res.once("finish", () => {
    if (!req.adminUser?._id) return;
    const parts = req.path.split("/").filter(Boolean);
    const resource = parts[0] || "admin";
    const actionVerb =
      parts[2] === "approve" || parts[2] === "reject" || parts[2] === "cancel"
        ? parts[2]
        : resource === "doctors" && parts[2] === "verification"
          ? req.body?.isVerified
            ? "verify"
            : "unverify"
          : req.method.toLowerCase();
    const action = `${actionVerb} ${resource}`.slice(0, 80);
    AdminAudit.create({
      actor: req.adminUser._id,
      action,
      resource: resource.slice(0, 80),
      resourceId: req.params.id || "",
      method: req.method,
      statusCode: res.statusCode,
    }).catch((error) => {
      console.error("Persist admin activity log error:", error);
    });
  });
  return next();
}

module.exports = {
  auditAdminMutation,
  createMedicineCatalogEntry,
  deleteMedicineCatalogEntry,
  getAbdmStatus,
  getActivity,
  getAppointments,
  getApplications,
  getDoctors,
  getEmergencies,
  getMedicineCatalog,
  getOverview,
  getPatients,
  getTelemedicine,
  updateMedicineCatalogEntry,
  appointmentController,
  doctorApplicationController,
  doctorController,
  emergencyController,
  telemedicineController,
};
