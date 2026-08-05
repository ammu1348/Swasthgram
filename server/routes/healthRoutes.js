const express = require("express");
const router = express.Router();

const {
  addHealthRecord,
  getMyHealthRecords,
  getHealthRecordById,
  updateHealthRecord,
  deleteHealthRecord,
} = require("../controllers/healthController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================
// Add Health Record
// POST /api/health/add
// ==========================
router.post("/add", authMiddleware, addHealthRecord);

// ==========================
// Get My Health Records
// GET /api/health/my
// ==========================
router.get("/my", authMiddleware, getMyHealthRecords);

// ==========================
// Get Single Health Record
// GET /api/health/:id
// ==========================
router.get("/:id", authMiddleware, getHealthRecordById);

// ==========================
// Update Health Record
// PUT /api/health/:id
// ==========================
router.put("/:id", authMiddleware, updateHealthRecord);

// ==========================
// Delete Health Record
// DELETE /api/health/:id
// ==========================
router.delete("/:id", authMiddleware, deleteHealthRecord);

module.exports = router;