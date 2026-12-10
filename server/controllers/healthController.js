const crypto = require("node:crypto");
const path = require("node:path");
const Doctor = require("../models/Doctor");
const HealthRecord = require("../models/HealthRecord");
const healthRecordStorage = require("../services/healthRecordStorage");
const {
  doctorCanAccessRecord,
  doctorHasAbdmConsent,
  doctorHasConfirmedAppointment,
} = require("../utils/doctorPatientAuthorization");

const allowedReports = new Map([
  [".pdf", "application/pdf"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
]);
const maximumReportSize = 10 * 1024 * 1024;
const validCategories = new Set([
  "Lab Report",
  "Prescription",
  "Scan",
  "Discharge Summary",
  "Other",
]);

function isValidReport(file) {
  const buffer = file.buffer;
  const extension = path.extname(file.originalname.replace(/\\/g, "/")).toLowerCase();
  const expectedMimeType = allowedReports.get(extension);
  if (!expectedMimeType || file.mimetype !== expectedMimeType) return false;

  if (
    expectedMimeType === "application/pdf" &&
    buffer.length >= 12 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-" &&
    buffer.subarray(-2048).includes(Buffer.from("%%EOF"))
  ) {
    return expectedMimeType;
  }
  if (
    expectedMimeType === "image/jpeg" &&
    buffer.length >= 4 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff &&
    buffer[buffer.length - 2] === 0xff &&
    buffer[buffer.length - 1] === 0xd9
  ) {
    return expectedMimeType;
  }
  if (
    expectedMimeType === "image/png" &&
    buffer.length >= 20 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    ) &&
    buffer.subarray(-12).equals(
      Buffer.from([
        0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
        0xae, 0x42, 0x60, 0x82,
      ])
    )
  ) {
    return expectedMimeType;
  }
  return false;
}

function cleanOriginalName(name) {
  const baseName = path.basename(name.replace(/\\/g, "/"));
  const cleaned = baseName.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255);
  return cleaned || "medical-report";
}

function handleStorageError(error, res) {
  if (error.code === "STORAGE_NOT_CONFIGURED") {
    return res.status(503).json({
      success: false,
      message:
        "Private health-record storage is not configured. Set HEALTH_RECORD_STORAGE_DIR to an absolute, private directory outside the application directory.",
    });
  }
  console.error("Health record storage error:", error);
  return res.status(500).json({
    success: false,
    message: "Health record storage operation failed.",
  });
}

const addHealthRecord = async (req, res) => {
  try {
    const {
      bloodPressure,
      sugarLevel,
      weight,
      temperature,
      diagnosis,
      prescription,
      notes,
    } = req.body;

    const record = await HealthRecord.create({
      patient: req.user.id,
      bloodPressure,
      sugarLevel,
      weight,
      temperature,
      diagnosis,
      prescription,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Health record added successfully",
      record,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Health record details are invalid.",
      });
    }
    console.error("Add Health Record Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const getMyHealthRecords = async (req, res) => {
  try {
    const records = await HealthRecord.find({ patient: req.user.id })
      .sort({ createdAt: -1 })
      .select("-file.storageKey");

    return res.status(200).json({
      success: true,
      count: records.length,
      records,
    });
  } catch (error) {
    console.error("Get Health Records Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const getPatientHealthRecords = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.patientId)) {
      return res.status(400).json({
        success: false,
        message: "Patient ID is invalid.",
      });
    }
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Doctor profile is not authorized to access records.",
      });
    }

    const records = await HealthRecord.find({ patient: req.params.patientId })
      .sort({ createdAt: -1 })
      .select("-file.storageKey");
    const hasAppointment = await doctorHasConfirmedAppointment(
      req.params.patientId,
      doctor
    );
    const accessibleRecords = hasAppointment
      ? records
      : await Promise.all(
          records.map(async (record) =>
            (await doctorHasAbdmConsent(record, doctor)) ? record : null
          )
        ).then((items) => items.filter(Boolean));

    if (!hasAppointment && accessibleRecords.length === 0 && records.length > 0) {
      return res.status(403).json({
        success: false,
        message: "No valid appointment or ABDM consent authorizes access.",
      });
    }
    if (records.length === 0 && !hasAppointment) {
      return res.status(403).json({
        success: false,
        message: "No valid appointment or ABDM consent authorizes access.",
      });
    }

    return res.status(200).json({
      success: true,
      count: accessibleRecords.length,
      records: accessibleRecords,
    });
  } catch (error) {
    console.error("Get Patient Health Records Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const getHealthRecordById = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Health record ID is invalid.",
      });
    }
    const record = await HealthRecord.findById(req.params.id).select(
      "+file.storageKey"
    );

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Health record not found",
      });
    }

    if (req.user.role === "patient") {
      if (record.patient.toString() !== req.user.id) {
        return res.status(404).json({
          success: false,
          message: "Health record not found",
        });
      }
    } else if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ userId: req.user.id });
      if (
        !doctor ||
        doctor.isVerified !== true ||
        !(await doctorCanAccessRecord(record, doctor))
      ) {
        return res.status(403).json({
          success: false,
          message: "No valid appointment or ABDM consent authorizes access.",
        });
      }
    } else {
      return res.status(403).json({
        success: false,
        message: "Insufficient role for this operation.",
      });
    }

    return res.status(200).json({ success: true, record });
  } catch (error) {
    console.error("Get Health Record Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const downloadHealthRecord = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Health record ID is invalid.",
      });
    }
    const record = await HealthRecord.findById(req.params.id).select(
      "+file.storageKey"
    );

    if (!record || record.recordType !== "document" || !record.file) {
      return res.status(404).json({
        success: false,
        message: "Health record file not found.",
      });
    }

    if (req.user.role === "patient") {
      if (record.patient.toString() !== req.user.id) {
        return res.status(404).json({
          success: false,
          message: "Health record file not found.",
        });
      }
    } else if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ userId: req.user.id });
      if (
        !doctor ||
        doctor.isVerified !== true ||
        !(await doctorCanAccessRecord(record, doctor))
      ) {
        return res.status(403).json({
          success: false,
          message: "No valid appointment or ABDM consent authorizes access.",
        });
      }
    } else {
      return res.status(403).json({
        success: false,
        message: "Insufficient role for this operation.",
      });
    }

    const fileContents = await healthRecordStorage.read(record.file.storageKey);
    const downloadName = cleanOriginalName(record.file.originalName);
    const asciiDownloadName = downloadName
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/["\\]/g, "_");
    const encodedDownloadName = encodeURIComponent(downloadName).replace(
      /['()*]/g,
      (character) =>
        `%${character.charCodeAt(0).toString(16).toUpperCase()}`
    );
    res.set({
      "Content-Type": record.file.mimeType,
      "Content-Disposition": `attachment; filename="${asciiDownloadName}"; filename*=UTF-8''${encodedDownloadName}`,
      "Content-Length": fileContents.length,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    return res.status(200).send(fileContents);
  } catch (error) {
    if (error.code === "STORAGE_NOT_CONFIGURED") {
      return handleStorageError(error, res);
    }
    if (error.code === "ENOENT") {
      console.error("Health record file is missing from private storage:", error);
      return res.status(404).json({
        success: false,
        message: "Health record file is unavailable.",
      });
    }
    console.error("Download Health Record Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const uploadHealthRecord = async (req, res) => {
  let storageKey;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "A medical report file is required.",
      });
    }
    if (!validCategories.has(req.body.category)) {
      return res.status(400).json({
        success: false,
        message: "A valid report category is required.",
      });
    }

    const mimeType = isValidReport(req.file);
    if (!mimeType) {
      return res.status(400).json({
        success: false,
        message: "File must be a valid PDF, JPG, JPEG, or PNG medical report.",
      });
    }

    storageKey = await healthRecordStorage.save(req.file.buffer);
    const record = await HealthRecord.create({
      patient: req.user.id,
      recordType: "document",
      category: req.body.category,
      notes: typeof req.body.notes === "string" ? req.body.notes.slice(0, 2000) : "",
      file: {
        storageKey,
        originalName: cleanOriginalName(req.file.originalname),
        mimeType,
        size: req.file.size,
        sha256: crypto.createHash("sha256").update(req.file.buffer).digest("hex"),
      },
    });

    return res.status(201).json({
      success: true,
      message: "Medical report uploaded successfully.",
      record,
    });
  } catch (error) {
    if (storageKey) {
      await healthRecordStorage.remove(storageKey).catch((cleanupError) => {
        console.error("Failed to clean up health report after upload failure:", cleanupError);
      });
    }
    if (error.code === "STORAGE_NOT_CONFIGURED") {
      return handleStorageError(error, res);
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Medical report metadata is invalid.",
      });
    }
    console.error("Upload Health Record Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const updateHealthRecord = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Health record ID is invalid.",
      });
    }
    const record = await HealthRecord.findOne({
      _id: req.params.id,
      patient: req.user.id,
      recordType: "clinical",
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Health record not found",
      });
    }

    const editableFields = [
      "bloodPressure",
      "sugarLevel",
      "weight",
      "temperature",
      "diagnosis",
      "prescription",
      "notes",
    ];
    for (const field of editableFields) {
      if (Object.hasOwn(req.body, field)) record[field] = req.body[field];
    }
    await record.save();

    return res.status(200).json({
      success: true,
      message: "Health record updated successfully",
      record,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Health record details are invalid.",
      });
    }
    console.error("Update Health Record Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

const deleteHealthRecord = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Health record ID is invalid.",
      });
    }
    const record = await HealthRecord.findOne({
      _id: req.params.id,
      patient: req.user.id,
    }).select("+file.storageKey");

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Health record not found",
      });
    }

    if (record.file?.storageKey) {
      try {
        await healthRecordStorage.remove(record.file.storageKey);
      } catch (error) {
        return handleStorageError(error, res);
      }
    }
    await record.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Health record deleted successfully",
    });
  } catch (error) {
    console.error("Delete Health Record Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

module.exports = {
  addHealthRecord,
  deleteHealthRecord,
  downloadHealthRecord,
  getHealthRecordById,
  getMyHealthRecords,
  getPatientHealthRecords,
  updateHealthRecord,
  uploadHealthRecord,
  isValidReport,
  maximumReportSize,
};
