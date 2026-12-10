const mongoose = require("mongoose");

const abdmProfessionalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    hpId: { type: String, index: true, sparse: true },
    hprId: { type: String, index: true, sparse: true },
    hprReferenceNumber: { type: String },
    status: { type: String, default: "Draft" },
    masterDataSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AbdmProfessional", abdmProfessionalSchema);
