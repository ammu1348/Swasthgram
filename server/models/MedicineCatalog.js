const mongoose = require("mongoose");

const medicineCatalogSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    genericName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },
    form: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    strength: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    manufacturer: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

medicineCatalogSchema.index({ name: 1, strength: 1 }, { unique: true });

module.exports = mongoose.model("MedicineCatalog", medicineCatalogSchema);
