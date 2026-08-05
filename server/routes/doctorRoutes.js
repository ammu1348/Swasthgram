const express = require("express");
const router = express.Router();

const {
  addDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
} = require("../controllers/doctorController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================
// Add Doctor
// POST /api/doctors/add
// ==========================
router.post("/add", authMiddleware, addDoctor);

// ==========================
// Get All Doctors
// GET /api/doctors
// ==========================
router.get("/", getDoctors);

// ==========================
// Get Single Doctor
// GET /api/doctors/:id
// ==========================
router.get("/:id", getDoctorById);

// ==========================
// Update Doctor
// PUT /api/doctors/:id
// ==========================
router.put("/:id", authMiddleware, updateDoctor);

// ==========================
// Delete Doctor
// DELETE /api/doctors/:id
// ==========================
router.delete("/:id", authMiddleware, deleteDoctor);

module.exports = router;