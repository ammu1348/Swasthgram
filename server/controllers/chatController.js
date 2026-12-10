
const ChatHistory = require("../models/ChatHistory");

// Get all conversations of logged-in user
const getChatHistory = async (req, res) => {
  try {
    const history = await ChatHistory.aggregate([
      {
        $match: {
          user: new (require("mongoose").Types.ObjectId)(req.user.id),
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: {
            $ifNull: ["$conversationId", { $toString: "$_id" }],
          },
          title: { $first: "$title" },
          lastMessage: { $first: "$message" },
          updatedAt: { $first: "$createdAt" },
          messageCount: { $sum: 1 },
        },
      },
      {
        $sort: { updatedAt: -1 },
      },
    ]);

    res.status(200).json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    console.error("CHAT HISTORY ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get one conversation
const getConversation = async (req, res) => {
  try {
    const conversation = await ChatHistory.find({
      user: req.user.id,
      conversationId: req.params.conversationId,
    }).sort({ createdAt: 1 });

    if (!conversation.length) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete one conversation
const deleteConversation = async (req, res) => {
  try {
    const result = await ChatHistory.deleteMany({
      user: req.user.id,
      conversationId: req.params.conversationId,
    });

    if (!result.deletedCount) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getChatHistory,
  getConversation,
  deleteConversation,
};
