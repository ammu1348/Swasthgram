const mongoose = require("mongoose");

const procedureSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    services: [{
      name: { type: String, required: true },
      serviceId: { type: String },
      description: { type: String },
      amount: { type: Number, required: true, min: 0 },
    }],
  },
  { _id: false }
);

const abdmScanPaySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    role: { type: String, enum: ["phr", "hip", "hiu"], required: true },
    intent: { type: String, enum: ["OPEN_PAYMENT_ORDER", "PAYMENT_ORDER"], required: true },
    status: {
      type: String,
      enum: [
        "OPEN_ORDER_REQUESTED",
        "OPEN_ORDERS_RECEIVED",
        "SELECTION_REQUESTED",
        "PAYMENT_BUNDLE_RECEIVED",
        "STATUS_REQUESTED",
        "SUCCESS",
        "CANCELED",
        "PENDING",
        "FAIL",
        "REFUND_INITIATED",
        "REFUND_SUCCESS",
      ],
      default: "OPEN_ORDER_REQUESTED",
      index: true,
    },
    openOrderRequestId: { type: mongoose.Schema.Types.Mixed, index: true },
    abhaAddress: { type: String, default: "" },
    patientUid: { type: String, default: "" },
    hipId: { type: String, default: "" },
    hiuId: { type: String, default: "" },
    counterId: { type: mongoose.Schema.Types.Mixed, default: null },
    procedures: [procedureSchema],
    paymentBundle: {
      paymentMode: { type: String },
      paymentUrl: { type: String },
      orderNumber: { type: String },
      amount: { type: Number, min: 0 },
      merchantId: { type: String },
      description: { type: String },
    },
    transactionId: { type: String, index: true },
    orderNumber: { type: String, index: true },
    paymentDate: { type: Date },
    paymentReceiptLink: { type: String },
    callbackRequestIds: [{ type: String }],
  },
  { timestamps: true }
);

abdmScanPaySchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model("AbdmScanPay", abdmScanPaySchema);
