const mongoose = require("mongoose");

const adminAuditSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      maxlength: 80,
    },
    resource: {
      type: String,
      required: true,
      maxlength: 80,
    },
    resourceId: {
      type: String,
      default: "",
      maxlength: 80,
    },
    method: {
      type: String,
      required: true,
      maxlength: 10,
    },
    statusCode: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdminAudit", adminAuditSchema);
