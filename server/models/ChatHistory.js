
const mongoose = require("mongoose");

const chatHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    conversationId: {
      type: String,
      required: true,
      index: true,
    },

    title: {
      type: String,
      default: "New Conversation",
    },

    message: {
      type: String,
      required: true,
    },

    response: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

chatHistorySchema.index({
  user: 1,
  conversationId: 1,
  createdAt: 1,
});

module.exports = mongoose.model(
  "ChatHistory",
  chatHistorySchema
);
