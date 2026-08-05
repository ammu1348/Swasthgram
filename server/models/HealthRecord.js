const mongoose = require("mongoose");

const healthRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    bloodPressure: {
      type: String,
      required: true,
    },

    sugarLevel: {
      type: String,
      required: true,
    },

    weight: {
      type: Number,
      required: true,
    },

    temperature: {
      type: Number,
      required: true,
    },

    diagnosis: {
      type: String,
      required: true,
    },

    prescription: {
      type: String,
      required: true,
    },

    notes: {
      type: String,
      default: "",
    },

    recordDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("HealthRecord", healthRecordSchema);