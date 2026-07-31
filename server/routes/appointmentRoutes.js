const express = require("express");
const router = express.Router();

const {
  bookAppointment,
  getMyAppointments,
} = require("../controllers/appointmentController");

const authMiddleware = require("../middleware/authMiddleware");

// Book Appointment
router.post("/book", authMiddleware, bookAppointment);

// Get My Appointments
router.get("/my", authMiddleware, getMyAppointments);

module.exports = router;