const mongoose = require("mongoose");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const { createNotification } = require("./notificationController");

function createControllerError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function respondWithApplicationError(res, error, operation) {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A Doctor profile is already linked to this user or application.",
    });
  }

  if (
    error.code === 20 ||
    (error.codeName === "IllegalOperation" && /transaction/i.test(error.message || "")) ||
    /Transaction numbers are only allowed on a replica set member or mongos/i.test(
      error.message || ""
    )
  ) {
    return res.status(503).json({
      success: false,
      message: "Doctor approval requires MongoDB transaction support.",
    });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(`${operation} Doctor Application Error:`, error);
  return res.status(500).json({
    success: false,
    message: "Server Error",
  });
}

const submitDoctorApplication = async (req, res) => {
  try {
    const userId = req.user.id;
    const existingApplication = await DoctorApplication.findOne({
      userId,
      status: "pending",
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending doctor application.",
      });
    }

    const {
      name,
      specialization,
      qualifications,
      experience,
      hospital,
      registrationNumber,
      registrationCouncil,
      fee,
      availableDays,
      availableTime,
      city,
      state,
    } = req.body || {};

    const application = await DoctorApplication.create({
      userId,
      name,
      specialization,
      qualifications,
      experience,
      hospital,
      registrationNumber,
      registrationCouncil,
      fee,
      availableDays,
      availableTime,
      city,
      state,
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Doctor application submitted successfully",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending doctor application.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Submit Doctor Application Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const listPendingDoctorApplications = async (req, res) => {
  try {
    const applications = await DoctorApplication.find({
      status: "pending",
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    console.error("List Doctor Applications Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const approveDoctorApplication = async (req, res) => {
  let session;
  let applicationResult;
  let doctorResult;

  try {
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const application = await DoctorApplication.findById(
        req.params.id
      ).session(session);

      if (!application) {
        throw createControllerError(404, "Doctor application not found.");
      }

      if (application.status !== "pending") {
        throw createControllerError(
          409,
          "Only pending applications can be approved."
        );
      }

      const user = await User.findById(application.userId).session(session);
      if (!user) {
        throw createControllerError(
          404,
          "The applicant account no longer exists."
        );
      }

      if (user.role !== "patient") {
        throw createControllerError(
          409,
          "The applicant account is no longer a patient."
      );
      }

      const existingDoctor = await Doctor.findOne({
        $or: [
          { userId: user._id },
          { applicationId: application._id },
        ],
      }).session(session);

      if (existingDoctor) {
        throw createControllerError(
          409,
          "A Doctor profile is already linked to this user or application."
        );
      }

      const [doctor] = await Doctor.create(
        [
          {
            userId: user._id,
            applicationId: application._id,
            name: application.name,
            specialization: application.specialization,
            qualifications: application.qualifications,
            experience: application.experience,
            hospital: application.hospital,
            registrationNumber: application.registrationNumber,
            registrationCouncil: application.registrationCouncil,
            fee: application.fee,
            availableDays: application.availableDays,
            availableTime: application.availableTime,
            city: application.city,
            state: application.state,
            isVerified: true,
          },
        ],
        { session }
      );

      application.status = "approved";
      await application.save({ session });

      user.role = "doctor";
      await user.save({ session });

      applicationResult = application;
      doctorResult = doctor;
    });

    void createNotification({
      user: applicationResult.userId,
      type: "application_status",
      title: "Doctor application approved",
      body: "Your doctor application has been approved. You are now a verified doctor on Swasthgram.",
      refId: applicationResult._id,
    });

    return res.status(200).json({
      success: true,
      message: "Doctor application approved successfully.",
      application: applicationResult,
      doctor: doctorResult,
    });
  } catch (error) {
    return respondWithApplicationError(
      res,
      error,
      "Approve"
    );
  } finally {
    if (session) {
      try {
        await session.endSession();
      } catch (error) {
        console.error("End Doctor Approval Session Error:", error);
      }
    }
  }
};

const rejectDoctorApplication = async (req, res) => {
  try {
    const application = await DoctorApplication.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "pending",
      },
      {
        $set: { status: "rejected" },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!application) {
      const existingApplication = await DoctorApplication.findById(
        req.params.id
      );
      if (!existingApplication) {
        throw createControllerError(404, "Doctor application not found.");
      }

      throw createControllerError(
        409,
        "Only pending applications can be rejected."
      );
    }

    void createNotification({
      user: application.userId,
      type: "application_status",
      title: "Doctor application rejected",
      body: "Your doctor application was not approved. You can review the requirements and apply again.",
      refId: application._id,
    });

    return res.status(200).json({
      success: true,
      message: "Doctor application rejected successfully.",
      application,
    });
  } catch (error) {
    return respondWithApplicationError(res, error, "Reject");
  }
};

module.exports = {
  submitDoctorApplication,
  listPendingDoctorApplications,
  approveDoctorApplication,
  rejectDoctorApplication,
};