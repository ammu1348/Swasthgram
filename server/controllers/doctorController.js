const Doctor = require("../models/Doctor");

// ==========================
// Add Doctor
// ==========================
const addDoctor = async (req, res) => {
  try {
    const {
      name,
      hospital,
      specialization,
      experience,
      fee,
      availableDays,
      availableTime,
      city,
      state,
    } = req.body;

    const doctor = await Doctor.create({
      name,
      hospital,
      specialization,
      experience,
      fee,
      availableDays,
      availableTime,
      city,
      state,
    });

    res.status(201).json({
      success: true,
      message: "Doctor added successfully",
      doctor,
    });
  } catch (error) {
    console.error("Add Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Get Doctors (Search + Filter)
// ==========================
const getDoctors = async (req, res) => {
  try {
    const {
      search,
      hospital,
      city,
      specialization,
    } = req.query;

    let filter = {
      status: "Available",
    };

    if (search) {
      filter.name = {
        $regex: search,
        $options: "i",
      };
    }

    if (hospital) {
      filter.hospital = hospital;
    }

    if (city) {
      filter.city = city;
    }

    if (specialization) {
      filter.specialization = specialization;
    }

    const doctors = await Doctor.find(filter);

    res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });

  } catch (error) {
    console.error("Get Doctors Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Get Single Doctor
// ==========================
const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    res.status(200).json({
      success: true,
      doctor,
    });

  } catch (error) {
    console.error("Get Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Update Doctor
// ==========================
const updateDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Doctor updated successfully",
      doctor,
    });

  } catch (error) {
    console.error("Update Doctor Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Delete Doctor
// ==========================
const deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    await doctor.deleteOne();

    res.status(200).json({
      success: true,
      message: "Doctor deleted successfully",
    });

  } catch (error) {
    console.error("Delete Doctor Error:", error);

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
  addDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
};