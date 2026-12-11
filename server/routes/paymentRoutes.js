const express = require("express");
const router = express.Router();

const {
  createPaymentOrder,
  verifyPayment,
  handleRazorpayWebhook,
  getAppointmentPayment,
  getPaymentReceipt,
} = require("../controllers/paymentController");

const authMiddleware = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");

// Razorpay server-to-server webhook. app.js mounts express.raw() for this
// exact path before the global JSON parser so the signature is checked
// against the untouched request body.
router.post("/webhook", handleRazorpayWebhook);

router.post(
  "/orders",
  authMiddleware,
  requireRoles("patient"),
  createPaymentOrder
);

router.post(
  "/verify",
  authMiddleware,
  requireRoles("patient"),
  verifyPayment
);

router.get(
  "/appointment/:appointmentId",
  authMiddleware,
  requireRoles("patient", "admin"),
  getAppointmentPayment
);

// Receipt data for a paid appointment. The controller allows the patient
// who owns the appointment, an admin, or the doctor of that appointment.
router.get(
  "/receipt/:appointmentId",
  authMiddleware,
  requireRoles("patient", "admin", "doctor"),
  getPaymentReceipt
);

module.exports = router;
