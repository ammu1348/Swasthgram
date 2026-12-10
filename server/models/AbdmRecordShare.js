const mongoose = require("mongoose");

const abdmRecordShareSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    direction: {
      type: String,
      enum: ["phr", "hiu"],
      required: true,
    },
    transactionId: { type: String, required: true, unique: true, index: true },
    requestId: { type: String, index: true },
    status: {
      type: String,
      enum: [
        "CREATED",
        "RECORD_SHARE_REQUESTED",
        "ON_SHARE_RECEIVED",
        "TRANSFER_ACCEPTED",
        "TRANSFERRED",
        "PARTIAL_TRANSFERRED",
        "RECEIVED",
        "PARTIAL_RECEIVED",
        "FAILED",
      ],
      default: "CREATED",
    },
    hiuId: { type: String, default: "" },
    counterId: { type: String, default: "" },
    sharedRecordCount: { type: Number, default: 0 },
    consent: {
      accessMode: { type: String, enum: ["VIEW"], default: "VIEW" },
      dataEraseAt: { type: Date },
      careContexts: [{
        patientReference: { type: String },
        careContextReference: { type: String },
      }],
    },
    dataPushUrl: { type: String, default: "" },
    keyMaterialReceived: { type: Boolean, default: false },
    transferEntries: [{
      careContextReference: { type: String },
      checksum: { type: String },
      media: { type: String },
      pageNumber: { type: Number },
      pageCount: { type: Number },
    }],
    statusResponses: [{
      careContextReference: { type: String },
      hiStatus: { type: String },
      description: { type: String },
    }],
    callbackRequestIds: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("AbdmRecordShare", abdmRecordShareSchema);
