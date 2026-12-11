const mongoose = require("mongoose");

const rescheduleHistorySchema = new mongoose.Schema(
  {
    oldDate: {
      type: String,
      required: true,
    },
    oldTime: {
      type: String,
      required: true,
    },
    newDate: {
      type: String,
      required: true,
    },
    newTime: {
      type: String,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changedByRole: {
      type: String,
      enum: ["patient", "admin"],
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    hospital: {
      type: String,
      required: true,
    },

    date: {
      type: String,
      required: true,
    },

    time: {
      type: String,
      required: true,
    },

    activeSlotKey: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },

    rescheduleHistory: {
      type: [rescheduleHistorySchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled"],
      default: "Pending",
    },

    // Booking still works without payment. A verified Razorpay payment
    // moves paymentStatus to "paid" and a Pending appointment to
    // "Confirmed" (see paymentController).
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "failed", "refunded"],
      default: "unpaid",
      index: true,
    },

    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },

    razorpayOrderId: {
      type: String,
      default: null,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
