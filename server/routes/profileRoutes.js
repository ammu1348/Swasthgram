const express = require("express");
const router = express.Router();

const {
  getMyProfile,
  updateProfile,
  deleteProfile,
} = require("../controllers/profileController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================
// Get My Profile
// GET /api/profile/my
// ==========================
router.get("/my", authMiddleware, getMyProfile);

// ==========================
// Update Profile
// PUT /api/profile/update
// ==========================
router.put("/update", authMiddleware, updateProfile);

// ==========================
// Delete Profile
// DELETE /api/profile/delete
// ==========================
router.delete("/delete", authMiddleware, deleteProfile);

module.exports = router;