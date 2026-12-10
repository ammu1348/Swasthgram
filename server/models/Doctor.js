const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      sparse: true,
    },

    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DoctorApplication",
      unique: true,
      sparse: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    qualifications: {
      type: String,
      trim: true,
    },

    registrationNumber: {
      type: String,
      trim: true,
    },

    registrationCouncil: {
      type: String,
      trim: true,
    },

    hospital: {
      type: String,
      required: true,
      trim: true,
    },

    specialization: {
      type: String,
      required: true,
      trim: true,
    },

    experience: {
      type: Number,
      required: true,
    },

    fee: {
      type: Number,
      required: true,
    },

    availableDays: [
      {
        type: String,
      },
    ],

    availableTime: {
      type: String,
      required: true,
    },

    city: {
      type: String,
      required: true,
    },

    state: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["Available", "Unavailable"],
      default: "Available",
    },

    isVerified: {
      type: Boolean,
    },

    abdm: {
      hpId: { type: String, index: true, sparse: true },
      hprId: { type: String, index: true, sparse: true },
      hfrId: { type: String, index: true, sparse: true },
      hiuId: { type: String, index: true, sparse: true },
      registrationStatus: { type: String, default: "UNLINKED" },
      linkedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Doctor", doctorSchema);