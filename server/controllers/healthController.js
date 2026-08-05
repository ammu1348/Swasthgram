const HealthRecord = require("../models/HealthRecord");

// ==========================
// Add Health Record
// ==========================
const addHealthRecord = async (req, res) => {
  try {
    const {
      bloodPressure,
      sugarLevel,
      weight,
      temperature,
      diagnosis,
      prescription,
      notes,
    } = req.body;

    const record = await HealthRecord.create({
      patient: req.user.id,
      bloodPressure,
      sugarLevel,
      weight,
      temperature,
      diagnosis,
      prescription,
      notes,
    });

    res.status(201).json({
      success: true,
      message: "Health record added successfully",
      record,
    });

  } catch (error) {
    console.error("Add Health Record Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Get My Health Records
// ==========================
const getMyHealthRecords = async (req, res) => {
  try {
    const records = await HealthRecord.find({
      patient: req.user.id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: records.length,
      records,
    });

  } catch (error) {
    console.error("Get Health Records Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Get Single Health Record
// ==========================
const getHealthRecordById = async (req, res) => {
  try {
    const record = await HealthRecord.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Health record not found",
      });
    }

    if (record.patient.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    res.status(200).json({
      success: true,
      record,
    });

  } catch (error) {
    console.error("Get Health Record Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Update Health Record
// ==========================
const updateHealthRecord = async (req, res) => {
  try {
    const record = await HealthRecord.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Health record not found",
      });
    }

    if (record.patient.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const updatedRecord = await HealthRecord.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Health record updated successfully",
      record: updatedRecord,
    });

  } catch (error) {
    console.error("Update Health Record Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Delete Health Record
// ==========================
const deleteHealthRecord = async (req, res) => {
  try {
    const record = await HealthRecord.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Health record not found",
      });
    }

    if (record.patient.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    await record.deleteOne();

    res.status(200).json({
      success: true,
      message: "Health record deleted successfully",
    });

  } catch (error) {
    console.error("Delete Health Record Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Exports
// ==========================
module.exports = {
  addHealthRecord,
  getMyHealthRecords,
  getHealthRecordById,
  updateHealthRecord,
  deleteHealthRecord,
};