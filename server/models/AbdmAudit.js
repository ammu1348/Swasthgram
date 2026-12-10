const mongoose = require("mongoose");

const abdmAuditSchema = new mongoose.Schema(
  {
    module: {
      type: String,
      enum: ["gateway", "m4", "record-share", "scan-pay", "scan-register"],
      required: true,
    },
    requestId: { type: String, index: true },
    transactionId: { type: String, index: true },
    correlationId: { type: String, index: true },
    direction: { type: String, enum: ["outbound", "inbound"], required: true },
    status: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

abdmAuditSchema.index({ module: 1, requestId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("AbdmAudit", abdmAuditSchema);
