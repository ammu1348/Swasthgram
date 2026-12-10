const express = require("express");
const multer = require("multer");
const router = express.Router();

const {
  addHealthRecord,
  deleteHealthRecord,
  downloadHealthRecord,
  getHealthRecordById,
  getMyHealthRecords,
  getPatientHealthRecords,
  updateHealthRecord,
  uploadHealthRecord,
  maximumReportSize,
} = require("../controllers/healthController");
const authMiddleware = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");
const healthRecordStorage = require("../services/healthRecordStorage");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maximumReportSize,
    files: 1,
    fields: 2,
    fieldSize: 2048,
    parts: 3,
  },
  fileFilter: (_req, file, callback) => {
    if (
      !["application/pdf", "image/jpeg", "image/png"].includes(file.mimetype)
    ) {
      return callback(new Error("Unsupported medical report file type."));
    }
    return callback(null, true);
  },
});

function requirePrivateStorage(req, res, next) {
  try {
    if (!healthRecordStorage.isConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          "Private health-record storage is not configured. Set HEALTH_RECORD_STORAGE_DIR to an absolute, private directory outside the application directory.",
      });
    }
    return next();
  } catch (error) {
    console.error("Invalid private health-record storage configuration:", error);
    return res.status(500).json({
      success: false,
      message: "Private health-record storage configuration is invalid.",
    });
  }
}

function parseUpload(req, res, next) {
  upload.single("file")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "Medical reports must be 10 MB or smaller.",
      });
    }
    return res.status(400).json({
      success: false,
      message: "Upload one PDF, JPG, or PNG medical report.",
    });
  });
}

router.post(
  "/upload",
  authMiddleware,
  requireRoles("patient"),
  requirePrivateStorage,
  parseUpload,
  uploadHealthRecord
);
router.get("/my", authMiddleware, requireRoles("patient"), getMyHealthRecords);
router.get(
  "/patient/:patientId",
  authMiddleware,
  requireRoles("doctor"),
  getPatientHealthRecords
);
router.get(
  "/download/:id",
  authMiddleware,
  requireRoles("patient", "doctor"),
  requirePrivateStorage,
  downloadHealthRecord
);
router.post("/add", authMiddleware, requireRoles("patient"), addHealthRecord);
router.get(
  "/:id",
  authMiddleware,
  requireRoles("patient", "doctor"),
  getHealthRecordById
);
router.put("/:id", authMiddleware, requireRoles("patient"), updateHealthRecord);
router.delete("/:id", authMiddleware, requireRoles("patient"), deleteHealthRecord);

module.exports = router;
