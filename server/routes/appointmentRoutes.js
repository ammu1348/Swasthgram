const express = require("express");
const router = express.Router();

const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
} = require("../controllers/appointmentController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================
// Book Appointment
// POST /api/appointments/book
// ==========================
router.post("/book", authMiddleware, bookAppointment);

// ==========================
// Get My Appointments
// GET /api/appointments/my
// ==========================
router.get("/my", authMiddleware, getMyAppointments);

// ==========================
// Cancel Appointment
// PATCH /api/appointments/cancel/:id
// ==========================
router.patch(
  "/cancel/:id",
  authMiddleware,
  cancelAppointment
);

module.exports = router;