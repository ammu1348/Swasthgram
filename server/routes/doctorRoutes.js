const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/doctorController");

const protect = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");
const {
  getDoctorSchedule,
  saveDoctorSchedule,
  getAvailableDoctorSlots,
} = require("../controllers/doctorScheduleController");

// ==========================
// Add Doctor
// POST /api/doctors/add
// ==========================
router.post("/add", protect, requireRoles("admin"), addDoctor);

// ==========================
// Get All Doctors
// GET /api/doctors
// ==========================
router.get("/", getDoctors);

router.get(
  "/admin/unverified",
  protect,
  requireRoles("admin"),
  getUnverifiedDoctors
);
router.get(
  "/admin/:id",
  protect,
  requireRoles("admin"),
  getAdminDoctorById
);
router.get(
  "/me",
  protect,
  requireRoles("doctor"),
  getOwnDoctorProfile
);
router.get(
  "/manage/:id",
  protect,
  requireRoles("doctor", "admin"),
  getDoctorForManagement
);
router.patch(
  "/admin/:id/verification",
  protect,
  requireRoles("admin"),
  setDoctorVerificationStatus
);
router.get(
  "/:id/schedule",
  protect,
  requireRoles("doctor", "admin"),
  getDoctorSchedule
);
router.put(
  "/:id/schedule",
  protect,
  requireRoles("doctor", "admin"),
  saveDoctorSchedule
);
router.get("/:id/slots", getAvailableDoctorSlots);

// ==========================
// Get Single Doctor
// GET /api/doctors/:id
// ==========================
router.get("/:id", getDoctorById);

// ==========================
// Update Doctor
// PUT /api/doctors/:id
// ==========================
router.put("/:id", protect, requireRoles("admin", "doctor"), updateDoctor);

// ==========================
// Delete Doctor
// DELETE /api/doctors/:id
// ==========================
router.delete("/:id", protect, requireRoles("admin"), deleteDoctor);

module.exports = router;