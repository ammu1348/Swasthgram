const express = require("express");
const router = express.Router();

const {
  getMyNotifications,
  markOneRead,
  markAllRead,
} = require("../controllers/notificationController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================
// Get My Notifications (paginated, own only)
// GET /api/notifications?page=1&limit=20
// ==========================
router.get("/", authMiddleware, getMyNotifications);

// ==========================
// Mark All Notifications As Read
// PATCH /api/notifications/read-all
// (registered before "/:id/read" so "read-all" is not treated as an id)
// ==========================
router.patch("/read-all", authMiddleware, markAllRead);

// ==========================
// Mark One Notification As Read
// PATCH /api/notifications/:id/read
// ==========================
router.patch("/:id/read", authMiddleware, markOneRead);

module.exports = router;
