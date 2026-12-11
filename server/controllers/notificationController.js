const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// Best-effort notification writer shared by the other controllers.
// It never throws: a failed notification must never fail the main
// operation (booking, approval, prescription, ...). Returns the
// created notification, or null when nothing was written.
const createNotification = async ({ user, type, title, body, refId }) => {
  try {
    if (!user || !type || !title || !body) {
      return null;
    }

    return await Notification.create({
      user,
      type,
      title,
      body,
      refId: refId || null,
    });
  } catch (error) {
    console.error("Create Notification Error:", error);
    return null;
  }
};

const getMyNotifications = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Notification.countDocuments({ user: req.user.id }),
      Notification.countDocuments({ user: req.user.id, read: false }),
    ]);

    return res.status(200).json({
      success: true,
      notifications,
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
      unreadCount,
    });
  } catch (error) {
    console.error("Get Notifications Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const markOneRead = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Notification ID is invalid.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
      },
      {
        $set: { read: true },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const markAllRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      {
        user: req.user.id,
        read: false,
      },
      {
        $set: { read: true },
      }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

module.exports = {
  createNotification,
  getMyNotifications,
  markOneRead,
  markAllRead,
};
