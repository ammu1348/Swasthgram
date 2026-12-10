const mongoose = require("mongoose");


const telemedicineSchema = new mongoose.Schema(
  {

    // Doctor Details
    doctorName: {
      type: String,
      required: true,
      trim: true,
    },


    doctorSpecialization: {
      type: String,
      required: true,
      trim: true,
    },


    // Patient Details
    patientName: {
      type: String,
      required: true,
      trim: true,
    },


    // Online Meeting Details
    meetingLink: {
      type: String,
      required: true,
      trim: true,
    },


    meetingDate: {
      type: Date,
      required: true,
    },


    meetingTime: {
      type: String,
      required: true,
    },


    // Meeting Status
    status: {
      type: String,
      enum: [
        "Scheduled",
        "Completed",
        "Cancelled",
      ],
      default: "Scheduled",
    },


    // User who created meeting
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },


  },
  {
    timestamps: true,
  }
);



module.exports = mongoose.model(
  "Telemedicine",
  telemedicineSchema
);