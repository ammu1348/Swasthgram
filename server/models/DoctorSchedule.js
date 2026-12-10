const mongoose = require("mongoose");

function toMinutes(value) {
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return null;
  }
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function hasValidWeeklySchedule(workingDays) {
  const seenDays = new Set();

  for (const workingDay of workingDays) {
    const start = toMinutes(workingDay.startTime);
    const end = toMinutes(workingDay.endTime);
    if (
      seenDays.has(workingDay.dayOfWeek) ||
      start === null ||
      end === null ||
      start >= end
    ) {
      return false;
    }

    seenDays.add(workingDay.dayOfWeek);
    const breaks = (workingDay.breaks || [])
      .map((breakTime) => ({
        start: toMinutes(breakTime.startTime),
        end: toMinutes(breakTime.endTime),
      }))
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
        return false;
      }
    }
  }

  return true;
}

const breakSchema = new mongoose.Schema(
  {
    startTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
  },
  { _id: false }
);

const workingDaySchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    startTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
    breaks: {
      type: [breakSchema],
      default: [],
    },
  },
  { _id: false }
);

const doctorScheduleSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      unique: true,
    },
    timeZone: {
      type: String,
      enum: ["Asia/Kolkata"],
      default: "Asia/Kolkata",
      required: true,
    },
    consultationDurationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 240,
      validate: Number.isInteger,
    },
    workingDays: {
      type: [workingDaySchema],
      default: [],
      validate: {
        validator: hasValidWeeklySchedule,
        message:
          "Working days must not overlap and breaks must fit inside working hours.",
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DoctorSchedule", doctorScheduleSchema);
