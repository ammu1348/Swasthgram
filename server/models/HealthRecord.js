const mongoose = require("mongoose");

const healthRecordFileSchema = new mongoose.Schema(
  {
    storageKey: {
      type: String,
      required: function () {
        return this.parent().recordType === "document";
      },
      select: false,
    },
    originalName: {
      type: String,
      required: function () {
        return this.parent().recordType === "document";
      },
      maxlength: 255,
    },
    mimeType: {
      type: String,
      enum: ["application/pdf", "image/jpeg", "image/png"],
      required: function () {
        return this.parent().recordType === "document";
      },
    },
    size: {
      type: Number,
      min: 1,
      required: function () {
        return this.parent().recordType === "document";
      },
    },
    sha256: {
      type: String,
      match: /^[a-f0-9]{64}$/,
      required: function () {
        return this.parent().recordType === "document";
      },
    },
  },
  { _id: false }
);

const healthRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recordType: {
      type: String,
      enum: ["clinical", "document"],
      default: "clinical",
      required: true,
    },
    category: {
      type: String,
      enum: [
        "Lab Report",
        "Prescription",
        "Scan",
        "Discharge Summary",
        "Other",
      ],
      required: function () {
        return this.recordType === "document";
      },
    },
    file: {
      type: healthRecordFileSchema,
      required: function () {
        return this.recordType === "document";
      },
    },

    bloodPressure: {
      type: String,
      required: function () {
        return this.recordType !== "document";
      },
    },

    sugarLevel: {
      type: String,
      required: function () {
        return this.recordType !== "document";
      },
    },

    weight: {
      type: Number,
      required: function () {
        return this.recordType !== "document";
      },
    },

    temperature: {
      type: Number,
      required: function () {
        return this.recordType !== "document";
      },
    },

    diagnosis: {
      type: String,
      required: function () {
        return this.recordType !== "document";
      },
    },

    prescription: {
      type: String,
      required: function () {
        return this.recordType !== "document";
      },
    },

    notes: {
      type: String,
      default: "",
    },

    recordDate: {
      type: Date,
      default: Date.now,
    },
    abdm: {
      source: { type: String, enum: ["local", "abdm"], default: "local" },
      careContextReference: { type: String, index: true, sparse: true },
      shareTransactionId: { type: String, index: true, sparse: true },
      consentStatus: { type: String, enum: ["NONE", "GRANTED", "EXPIRED", "REVOKED"], default: "NONE" },
      consentExpiresAt: { type: Date },
      receivedAt: { type: Date },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_document, value) => {
        if (value.file) delete value.file.storageKey;
        return value;
      },
    },
  }
);

module.exports = mongoose.model("HealthRecord", healthRecordSchema);