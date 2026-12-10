const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    prescribedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null,
    },

    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },

    abdmAuthorizationRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HealthRecord",
      default: null,
    },

    authorizationMethod: {
      type: String,
      enum: ["patient", "appointment", "abdm"],
      default: "patient",
      required: true,
    },

    medicineName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    dosage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    timing: {
      type: String,
      enum: [
        "Morning",
        "Afternoon",
        "Night",
        "Morning & Night",
        "Morning, Afternoon & Night",
      ],
      required: function () {
        return !this.prescribedBy;
      },
    },

    frequency: {
      type: String,
      trim: true,
      maxlength: 120,
      required: function () {
        return Boolean(this.prescribedBy);
      },
    },

    duration: {
      type: String,
      trim: true,
      maxlength: 120,
      required: function () {
        return Boolean(this.prescribedBy);
      },
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    startDate: {
      type: Date,
      required: true,
      validate: {
        validator: (date) => date instanceof Date && !Number.isNaN(date.getTime()),
        message: "Start date must be valid.",
      },
    },

    endDate: {
      type: Date,
      required: true,
      validate: [
        {
          validator: (date) =>
            date instanceof Date && !Number.isNaN(date.getTime()),
          message: "End date must be valid.",
        },
        {
          validator: function (endDate) {
            return !this.startDate || endDate >= this.startDate;
          },
          message: "End date must be on or after the start date.",
        },
      ],
    },

    status: {
      type: String,
      enum: ["active", "completed", "discontinued"],
      default: "active",
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Medicine", medicineSchema);