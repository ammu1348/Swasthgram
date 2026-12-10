const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      default: null,
    },

    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
    },

    authProvider: {
      type: String,
      enum: ["local", "firebase", "google"],
      default: "local",
    },

    role: {
      type: String,
      enum: ["patient", "doctor", "admin", "asha"],
      required: true,
      default: "patient",
    },
    abdm: {
      abhaAddress: { type: String, default: undefined },
      abhaAddressHash: { type: String, index: true, sparse: true },
      abhaNumberHash: { type: String, index: true, sparse: true },
      hprId: { type: String, index: true, sparse: true },
      hfrId: { type: String, index: true, sparse: true },
      verifiedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);