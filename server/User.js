
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    // User's full name
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // User's email address
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Existing JWT users ke hashed passwords
    // Firebase users ke liye password required nahi hai
    password: {
      type: String,
      default: null,
    },

    // Firebase Authentication UID
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
    },

    // User roles
    role: {
      type: String,
      enum: ["patient", "doctor", "admin", "asha"],
      default: "patient",
    },
  },
  {
    timestamps: true,
  }
);

// Export User Model
module.exports = mongoose.model("User", userSchema);
