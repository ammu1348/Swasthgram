const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const DoctorSchedule = require("../models/DoctorSchedule");
const DEFAULT_DURATION_MINUTES = 30;
const {
  TIME_ZONE,
  TIME_PATTERN,
  timeToMinutes,
  parseDate,
  appointmentQuery,
  generateAvailableSlots,
} = require("../utils/appointmentAvailability");

function normalizeSchedule(body) {
  if (
    !body ||
    typeof body !== "object" ||
    !Array.isArray(body.workingDays) ||
    !Number.isInteger(body.consultationDurationMinutes) ||
    body.consultationDurationMinutes < 5 ||
    body.consultationDurationMinutes > 240
  ) {
    return {
      error:
        "Provide workingDays and an integer consultationDurationMinutes from 5 to 240.",
    };
  }

  const scheduledDays = new Set();
  const workingDays = [];

  for (const day of body.workingDays) {
    if (
      !day ||
      !Number.isInteger(day.dayOfWeek) ||
      day.dayOfWeek < 0 ||
      day.dayOfWeek > 6 ||
      scheduledDays.has(day.dayOfWeek)
    ) {
      return {
        error: "Each weekday may have only one non-overlapping work window.",
      };
    }

    const start = timeToMinutes(day.startTime);
    const end = timeToMinutes(day.endTime);
    if (start === null || end === null || start >= end) {
      return {
        error: "Working-day times must be valid and end after they start.",
      };
    }

    if (day.breaks !== undefined && !Array.isArray(day.breaks)) {
      return { error: "Breaks must be an array of startTime/endTime ranges." };
    }

    const breaks = (day.breaks || [])
      .map((breakTime) => {
        const breakStart = timeToMinutes(breakTime?.startTime);
        const breakEnd = timeToMinutes(breakTime?.endTime);
        return {
          startTime: breakTime?.startTime,
          endTime: breakTime?.endTime,
          start: breakStart,
          end: breakEnd,
        };
      })
      .sort((left, right) => left.start - right.start);

    for (let index = 0; index < breaks.length; index += 1) {
      const currentBreak = breaks[index];
      const previousBreak = breaks[index - 1];
      if (
        currentBreak.start === null ||
        currentBreak.end === null ||
        currentBreak.start < start ||
        currentBreak.end > end ||
        currentBreak.start >= currentBreak.end ||
        (previousBreak && currentBreak.start < previousBreak.end)
      ) {
        return {
          error:
            "Breaks must be valid, non-overlapping ranges inside working hours.",
        };
      }
    }

    scheduledDays.add(day.dayOfWeek);
    workingDays.push({
      dayOfWeek: day.dayOfWeek,
      startTime: day.startTime,
      endTime: day.endTime,
      breaks: breaks.map(({ startTime, endTime }) => ({
        startTime,
        endTime,
      })),
    });
  }

  return {
    value: {
      timeZone: TIME_ZONE,
      consultationDurationMinutes: body.consultationDurationMinutes,
      workingDays: workingDays.sort(
        (left, right) => left.dayOfWeek - right.dayOfWeek
      ),
    },
  };
}

async function findManageableDoctor(req, res) {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404).json({ success: false, message: "Doctor not found." });
    return null;
  }

  if (req.user.role === "doctor") {
    if (String(doctor.userId) !== String(req.user.id)) {
      res.status(403).json({
        success: false,
        message: "You can only manage your own schedule.",
      });
      return null;
    }

    if (doctor.isVerified !== true) {
      res.status(403).json({
        success: false,
        message: "Only verified doctors can manage their schedule.",
      });
      return null;
    }
  }

  return doctor;
}

async function findPublicDoctor(doctorId) {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || doctor.isVerified !== true) {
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

const getDoctorSchedule = async (req, res) => {
  try {
    const doctor = await findManageableDoctor(req, res);
    if (!doctor) {
      return;
    }

    const schedule = await DoctorSchedule.findOne({ doctor: doctor._id });
    return res.status(200).json({
      success: true,
      schedule: schedule || {
        doctor: doctor._id,
        timeZone: TIME_ZONE,
        consultationDurationMinutes: DEFAULT_DURATION_MINUTES,
        workingDays: [],
      },
    });
  } catch (error) {
    console.error("Get Doctor Schedule Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const saveDoctorSchedule = async (req, res) => {
  try {
    const doctor = await findManageableDoctor(req, res);
    if (!doctor) {
      return;
    }

    const normalized = normalizeSchedule(req.body);
    if (normalized.error) {
      return res.status(400).json({
        success: false,
        message: normalized.error,
      });
    }

    const schedule = await DoctorSchedule.findOneAndUpdate(
      { doctor: doctor._id },
      { doctor: doctor._id, ...normalized.value },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Doctor schedule saved successfully.",
      schedule,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A schedule already exists for this doctor.",
      });
    }

    console.error("Save Doctor Schedule Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const getAvailableDoctorSlots = async (req, res) => {
  try {
    const date = req.query.date;
    if (!parseDate(date)) {
      return res.status(400).json({
        success: false,
        message: "date must be a valid YYYY-MM-DD value.",
      });
    }

    const doctor = await findPublicDoctor(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    if (doctor.status !== "Available") {
      return res.status(200).json({
        success: true,
        doctor: {
          id: doctor._id,
          name: doctor.name,
          specialization: doctor.specialization,
        },
        date,
        timeZone: TIME_ZONE,
        consultationDurationMinutes: null,
        slots: [],
      });
    }

    const schedule = await DoctorSchedule.findOne({ doctor: doctor._id });
    if (!schedule) {
      return res.status(200).json({
        success: true,
        doctor: {
          id: doctor._id,
          name: doctor.name,
          specialization: doctor.specialization,
        },
        date,
        timeZone: TIME_ZONE,
        consultationDurationMinutes: null,
        slots: [],
      });
    }

    const appointments = await Appointment.find(
      appointmentQuery(doctor._id, date)
    );
    const slots = generateAvailableSlots(schedule, date, appointments);

    return res.status(200).json({
      success: true,
      doctor: {
        id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
      },
      date,
      timeZone: TIME_ZONE,
      consultationDurationMinutes: schedule.consultationDurationMinutes,
      slots,
    });
  } catch (error) {
    console.error("Get Available Doctor Slots Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

module.exports = {
  getDoctorSchedule,
  saveDoctorSchedule,
  getAvailableDoctorSlots,
};
