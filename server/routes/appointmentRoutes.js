const express = require("express");
const router = express.Router();

const {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getAdminAppointments,
  cancelAppointment,
  rescheduleAppointment,
} = require("../controllers/appointmentController");

const authMiddleware = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");

// ==========================
// Book Appointment
// POST /api/appointments/book
// ==========================
router.post(
  "/book",
  authMiddleware,
  requireRoles("patient"),
  bookAppointment
);

// ==========================
// Get My Appointments
// GET /api/appointments/my
// ==========================
router.get(
  "/my",
  authMiddleware,
  requireRoles("patient"),
  getMyAppointments
);

router.get(
  "/doctor",
  authMiddleware,
  requireRoles("doctor"),
  getDoctorAppointments
);

router.get(
  "/admin",
  authMiddleware,
  requireRoles("admin"),
  getAdminAppointments
);

// ==========================
// Cancel Appointment
// PATCH /api/appointments/cancel/:id
// ==========================
router.patch(
  "/cancel/:id",
  authMiddleware,
  requireRoles("patient", "admin"),
  cancelAppointment
);

router.patch(
  "/reschedule/:id",
  authMiddleware,
  requireRoles("patient", "admin"),
  rescheduleAppointment
);

module.exports = router;