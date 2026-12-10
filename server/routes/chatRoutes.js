
const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  getChatHistory,
  getConversation,
  deleteConversation,
} = require("../controllers/chatController");

// Get all conversations
router.get(
  "/history",
  protect,
  getChatHistory
);

// Get a specific conversation
router.get(
  "/history/:conversationId",
  protect,
  getConversation
);

// Delete a conversation
router.delete(
  "/history/:conversationId",
  protect,
  deleteConversation
);

module.exports = router;

