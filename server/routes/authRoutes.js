
const express = require("express");
const router = express.Router();

const User = require("../models/User");

// Existing authentication controller
const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

// Firebase authentication controller
const {
  registerFirebaseUser,
  loginFirebaseUser,
} = require("../controllers/firebaseAuthController");

// Middlewares
const protect = require("../middleware/authMiddleware");
const verifyFirebaseToken = require("../middleware/firebaseAuthMiddleware");

// ==========================
// Existing JWT Routes
// ==========================

router.post("/register", registerUser);
router.post("/login", loginUser);

// ==========================
// Firebase Authentication Routes
// ==========================

router.post(
  "/firebase/register",
  verifyFirebaseToken.forRegistration,
  registerFirebaseUser
);

router.post(
  "/firebase/login",
  verifyFirebaseToken.forLogin,
  loginFirebaseUser
);

// ==========================
// Protected Route
// ==========================

router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Protected Route Accessed Successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        firebaseUid: user.firebaseUid,
        authProvider: user.authProvider,
      },
    });
  } catch (error) {
    console.error("Get Current User Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify current user",
    });
  }
});

module.exports = router;
