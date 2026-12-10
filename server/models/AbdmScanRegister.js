const mongoose = require("mongoose");

const abdmScanRegisterSchema = new mongoose.Schema(
  {
    localUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    hipId: { type: String, required: true, index: true },
    context: { type: String, required: true, index: true },
    requestId: { type: String, index: true },
    transactionId: { type: String, index: true },
    status: {
      type: String,
      enum: ["RECEIVED", "LINKED", "REGISTERED", "FAILED", "DUPLICATE"],
      default: "RECEIVED",
      index: true,
    },
    abhaAddressHash: { type: String, index: true },
    abhaNumberHash: { type: String, index: true },
    tokenNumber: { type: String },
    tokenExpiresAt: { type: Date },
    profileMatched: { type: Boolean, default: false },
  },
  { timestamps: true }
);

abdmScanRegisterSchema.index({ hipId: 1, context: 1, abhaAddressHash: 1 });

module.exports = mongoose.model("AbdmScanRegister", abdmScanRegisterSchema);
