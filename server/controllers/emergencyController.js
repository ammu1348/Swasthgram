const Emergency = require("../models/Emergency");

// ==========================
// Add Emergency Contact
// ==========================
const addEmergency = async (req, res) => {
  try {
    const {
      serviceName,
      phoneNumber,
      address,
      city,
      state,
      type,
    } = req.body;

    const emergency = await Emergency.create({
      serviceName,
      phoneNumber,
      address,
      city,
      state,
      type,
    });

    res.status(201).json({
      success: true,
      message: "Emergency contact added successfully",
      emergency,
    });

  } catch (error) {
    console.error("Add Emergency Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Get All Emergency Contacts
// ==========================
const getEmergencies = async (req, res) => {
  try {
    const emergencies = await Emergency.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: emergencies.length,
      emergencies,
    });

  } catch (error) {
    console.error("Get Emergency Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Get Single Emergency Contact
// ==========================
const getEmergencyById = async (req, res) => {
  try {
    const emergency = await Emergency.findById(req.params.id);

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found",
      });
    }

    res.status(200).json({
      success: true,
      emergency,
    });

  } catch (error) {
    console.error("Get Emergency By ID Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
// ==========================
// Update Emergency Contact
// ==========================
const updateEmergency = async (req, res) => {
  try {
    const emergency = await Emergency.findById(req.params.id);

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found",
      });
    }

    const updatedEmergency = await Emergency.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Emergency contact updated successfully",
      emergency: updatedEmergency,
    });

  } catch (error) {
    console.error("Update Emergency Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Delete Emergency Contact
// ==========================
const deleteEmergency = async (req, res) => {
  try {
    const emergency = await Emergency.findById(req.params.id);

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found",
      });
    }

    await emergency.deleteOne();

    res.status(200).json({
      success: true,
      message: "Emergency contact deleted successfully",
    });

  } catch (error) {
    console.error("Delete Emergency Error:", error);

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
  addEmergency,
  getEmergencies,
  getEmergencyById,
  updateEmergency,
  deleteEmergency,
};