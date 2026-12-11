const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const DoctorSchedule = require("../models/DoctorSchedule");
const { createNotification } = require("./notificationController");
const { formatDoctorName } = require("../utils/doctorName");
const {
  TIME_PATTERN,
  appointmentQuery,
  generateAvailableSlots,
  parseDate,
} = require("../utils/appointmentAvailability");

let activeSlotIndexPromise;

function ensureActiveSlotIndex() {
  if (!activeSlotIndexPromise) {
    activeSlotIndexPromise = Appointment.collection.createIndex(
      { activeSlotKey: 1 },
      { unique: true, sparse: true }
    );
    activeSlotIndexPromise.catch(() => {
      activeSlotIndexPromise = null;
    });
  }
  return activeSlotIndexPromise;
}

// Best-effort: notify the patient and the doctor about an appointment
// change. Never throws, so a notification failure cannot break booking.
async function notifyAppointmentUpdate(appointment, type, title, body) {
  try {
    await createNotification({
      user: appointment.patient,
      type,
      title,
      body,
      refId: appointment._id,
    });
    const doctor = await Doctor.findById(appointment.doctor);
    if (doctor?.userId) {
      await createNotification({
        user: doctor.userId,
        type,
        title,
        body,
        refId: appointment._id,
      });
    }
  } catch (error) {
    console.error("Notify Appointment Update Error:", error);
  }
}

function appointmentResponse(appointment) {
  const response =
    typeof appointment.toObject === "function"
      ? appointment.toObject()
      : { ...appointment };
  delete response.activeSlotKey;
  return response;
}

async function findBookableDoctor(doctorId) {
  const doctor = await Doctor.findById(doctorId);
  if (
    !doctor ||
    doctor.isVerified !== true ||
    doctor.status !== "Available"
  ) {
    return null;
  }

  if (doctor.applicationId) {
    const application = await DoctorApplication.findById(
      doctor.applicationId
    );
    if (!application || application.status !== "approved") {
      return null;
    }
  }

  return doctor;
}

const bookAppointment = async (req, res) => {
  try {
    const body = req.body || {};
    const doctorId = body.doctorId || body.doctor;
    const selectedSlot = body.slot || body.time;
    const { date } = body;

    if (
      !doctorId ||
      typeof doctorId !== "string" ||
      !mongoose.isValidObjectId(doctorId) ||
      !parseDate(date) ||
      typeof selectedSlot !== "string" ||
      !TIME_PATTERN.test(selectedSlot)
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid doctorId, date, and selected slot.",
      });
    }

    if (
      (body.doctorId && body.doctor && body.doctorId !== body.doctor) ||
      (body.slot && body.time && body.slot !== body.time)
    ) {
      return res.status(400).json({
        success: false,
        message: "Conflicting doctor or slot values were provided.",
      });
    }

    const doctor = await findBookableDoctor(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Verified and available doctor not found.",
      });
    }

    const schedule = await DoctorSchedule.findOne({ doctor: doctor._id });
    if (!schedule) {
      return res.status(409).json({
        success: false,
        message: "Doctor has no saved availability schedule.",
      });
    }

    await ensureActiveSlotIndex();
    const configuredSlots = generateAvailableSlots(schedule, date);
    if (!configuredSlots.includes(selectedSlot)) {
      return res.status(400).json({
        success: false,
        message: "Selected slot is outside working hours, during a break, or in the past.",
      });
    }

    const appointments = await Appointment.find(
      appointmentQuery(doctor._id, date)
    );
    const availableSlots = generateAvailableSlots(schedule, date, appointments);
    if (!availableSlots.includes(selectedSlot)) {
      return res.status(409).json({
        success: false,
        message: "Selected slot is no longer available.",
      });
    }

    const appointment = await Appointment.create({
      patient: req.user.id,
      doctor: doctor._id,
      hospital: doctor.hospital,
      date,
      time: selectedSlot,
      status: "Pending",
      activeSlotKey: `${doctor._id}:${date}:${selectedSlot}`,
    });

    void createNotification({
      user: req.user.id,
      type: "appointment_booked",
      title: "Appointment booked",
      body: `Your appointment with ${formatDoctorName(doctor.name)} is booked for ${date} at ${selectedSlot}.`,
      refId: appointment._id,
    });
    void createNotification({
      user: doctor.userId,
      type: "appointment_booked",
      title: "New appointment booked",
      body: `A new appointment was booked with you for ${date} at ${selectedSlot}.`,
      refId: appointment._id,
    });

    return res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      appointment: appointmentResponse(appointment),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Selected slot is already booked.",
      });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Appointment details are invalid.",
      });
    }

    console.error("Book Appointment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patient: req.user.id,
    })
      .populate("doctor")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    console.error("Get Patient Appointments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getDoctorAppointments = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "No Doctor profile is linked to this account.",
      });
    }

    const appointments = await Appointment.find({ doctor: doctor._id })
      .populate("doctor")
      .populate("patient", "name")
      .sort({ date: 1, time: 1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    console.error("Get Doctor Appointments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getAdminAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({})
      .populate("doctor")
      .populate("patient", "name email")
      .sort({ date: 1, time: 1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    console.error("Get Admin Appointments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const cancelAppointment = async (req, res) => {
  try {
    const filter = {
      _id: req.params.id,
      status: { $ne: "Cancelled" },
    };
    if (req.user.role === "patient") {
      filter.patient = req.user.id;
    }

    const appointment = await Appointment.findOneAndUpdate(
      filter,
      {
        $set: { status: "Cancelled" },
        $unset: { activeSlotKey: 1 },
      },
      {
        new: true,
        runValidators: true,
      }
    );
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    void notifyAppointmentUpdate(
      appointment,
      "appointment_cancelled",
      "Appointment cancelled",
      `The appointment on ${appointment.date} at ${appointment.time} was cancelled.`
    );

    return res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully.",
      appointment: appointmentResponse(appointment),
    });
  } catch (error) {
    console.error("Cancel Appointment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const rescheduleAppointment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Appointment ID is invalid.",
      });
    }

    const filter = {
      _id: req.params.id,
      status: { $in: ["Pending", "Confirmed"] },
    };
    if (req.user.role === "patient") {
      filter.patient = req.user.id;
    }

    const currentAppointment = await Appointment.findOne(filter);
    if (!currentAppointment) {
      return res.status(404).json({
        success: false,
        message: "Eligible appointment not found.",
      });
    }

    const body = req.body || {};
    const { date, slot } = body;
    if (!parseDate(date) || typeof slot !== "string" || !TIME_PATTERN.test(slot)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid date and selected slot.",
      });
    }
    if (date === currentAppointment.date && slot === currentAppointment.time) {
      return res.status(400).json({
        success: false,
        message: "Choose a different appointment date or slot.",
      });
    }

    const doctor = await findBookableDoctor(currentAppointment.doctor);
    if (!doctor) {
      return res.status(409).json({
        success: false,
        message: "The doctor is no longer verified and available.",
      });
    }

    const schedule = await DoctorSchedule.findOne({ doctor: doctor._id });
    if (!schedule) {
      return res.status(409).json({
        success: false,
        message: "Doctor has no saved availability schedule.",
      });
    }

    await ensureActiveSlotIndex();
    const configuredSlots = generateAvailableSlots(schedule, date);
    if (!configuredSlots.includes(slot)) {
      return res.status(400).json({
        success: false,
        message: "Selected slot is outside working hours, during a break, or in the past.",
      });
    }

    const appointments = await Appointment.find({
      ...appointmentQuery(doctor._id, date),
      _id: { $ne: currentAppointment._id },
    });
    const availableSlots = generateAvailableSlots(schedule, date, appointments);
    if (!availableSlots.includes(slot)) {
      return res.status(409).json({
        success: false,
        message: "Selected slot is no longer available.",
      });
    }

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: currentAppointment._id,
        date: currentAppointment.date,
        time: currentAppointment.time,
        status: { $in: ["Pending", "Confirmed"] },
        ...(req.user.role === "patient" ? { patient: req.user.id } : {}),
      },
      {
        $set: {
          date,
          time: slot,
          activeSlotKey: `${doctor._id}:${date}:${slot}`,
        },
        $push: {
          rescheduleHistory: {
            oldDate: currentAppointment.date,
            oldTime: currentAppointment.time,
            newDate: date,
            newTime: slot,
            changedBy: req.user.id,
            changedByRole: req.user.role,
          },
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!appointment) {
      return res.status(409).json({
        success: false,
        message: "Appointment changed before it could be rescheduled.",
      });
    }

    void notifyAppointmentUpdate(
      appointment,
      "appointment_rescheduled",
      "Appointment rescheduled",
      `The appointment was moved to ${date} at ${slot}.`
    );

    return res.status(200).json({
      success: true,
      message: "Appointment rescheduled successfully.",
      appointment: appointmentResponse(appointment),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Selected slot is already booked.",
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError" ||
      error.name === "BSONError"
    ) {
      return res.status(400).json({
        success: false,
        message: "Appointment details are invalid.",
      });
    }

    console.error("Reschedule Appointment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getAdminAppointments,
  cancelAppointment,
  rescheduleAppointment,
};
