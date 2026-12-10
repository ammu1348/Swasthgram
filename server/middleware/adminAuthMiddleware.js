const mongoose = require("mongoose");
const User = require("../models/User");

async function requireCurrentAdmin(req, res, next) {
  try {
    if (!req.user?.id || !mongoose.isValidObjectId(req.user.id)) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await User.findById(req.user.id).select("_id role");
    if (!user || user.role !== "admin" || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator access is required.",
      });
    }

    req.adminUser = user;
    return next();
  } catch (error) {
    console.error("Admin authorization error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify administrator access.",
    });
  }
}

module.exports = requireCurrentAdmin;
