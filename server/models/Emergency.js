const mongoose = require("mongoose");

const emergencySchema = new mongoose.Schema(
  {
    serviceName: {
      type: String,
      required: true,
      trim: true,
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      default: "",
    },

    city: {
      type: String,
      default: "",
    },

    state: {
      type: String,
      default: "",
    },

    type: {
      type: String,
      enum: [
        "Ambulance",
        "Police",
        "Fire Brigade",
        "Blood Bank",
        "Hospital",
        "Other",
      ],
      default: "Hospital",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Emergency", emergencySchema);