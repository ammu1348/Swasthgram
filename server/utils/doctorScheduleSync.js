const mongoose = require("mongoose");
const DoctorSchedule = require("../models/DoctorSchedule");
const { TIME_ZONE, timeToMinutes } = require("./appointmentAvailability");

const DEFAULT_DURATION_MINUTES = 30;

const DAY_NAME_TO_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

// "09:00 AM - 05:00 PM", "9 AM - 5 PM", "09:00 - 17:00", "09:00-17:00".
// Minutes and the AM/PM marker are optional on each side, spacing and
// case are flexible, and "-" may be an en/em dash.
const AVAILABLE_TIME_PATTERN =
  /^\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*[-–—]\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*$/i;

function toTwentyFourHour(hoursText, minutesText, meridiem) {
  let hours = Number(hoursText);
  const minutes = minutesText === undefined ? 0 : Number(minutesText);

  if (meridiem) {
    if (hours < 1 || hours > 12) {
      return null;
    }
    const isPm = meridiem.toLowerCase() === "pm";
    if (hours === 12) {
      hours = isPm ? 12 : 0;
    } else if (isPm) {
      hours += 12;
    }
  } else if (hours > 23) {
    return null;
  }

  return hours * 60 + minutes;
}

function minutesToTime(value) {
  const hours = Math.floor(value / 60)
    .toString()
    .padStart(2, "0");
  const minutes = (value % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

// Parses a Doctor.availableTime string into zero-padded 24h "HH:MM"
// start/end times, or returns null when it cannot be understood or
// the end is not after the start.
function parseAvailableTime(value) {
  if (typeof value !== "string") {
    return null;
  }

  const match = AVAILABLE_TIME_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const start = toTwentyFourHour(match[1], match[2], match[3]);
  const end = toTwentyFourHour(match[4], match[5], match[6]);
  if (start === null || end === null || start >= end) {
    return null;
  }

  return {
    startTime: minutesToTime(start),
    endTime: minutesToTime(end),
  };
}

// Maps Doctor.availableDays day names to sorted, unique dayOfWeek
// indexes (Sunday = 0 ... Saturday = 6). Unknown entries are ignored.
function normalizeAvailableDays(availableDays) {
  if (!Array.isArray(availableDays)) {
    return [];
  }

  const indexes = new Set();
  for (const day of availableDays) {
    if (typeof day !== "string") {
      continue;
    }
    const index = DAY_NAME_TO_INDEX[day.trim().toLowerCase()];
    if (index !== undefined) {
      indexes.add(index);
    }
  }

  return [...indexes].sort((left, right) => left - right);
}

// Keeps only the breaks that still fit inside the new working window,
// so a narrower availableTime cannot make the schedule invalid.
function breaksInsideWindow(breaks, startTime, endTime) {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  const kept = [];

  const sorted = (Array.isArray(breaks) ? breaks : [])
    .map((breakTime) => ({
      startTime: breakTime?.startTime,
      endTime: breakTime?.endTime,
      start: timeToMinutes(breakTime?.startTime),
      end: timeToMinutes(breakTime?.endTime),
    }))
    .filter(
      (breakTime) =>
        breakTime.start !== null &&
        breakTime.end !== null &&
        breakTime.start >= start &&
        breakTime.end <= end &&
        breakTime.start < breakTime.end
    )
    .sort((left, right) => left.start - right.start);

  for (const breakTime of sorted) {
    const previous = kept[kept.length - 1];
    if (previous && breakTime.start < timeToMinutes(previous.endTime)) {
      continue;
    }
    kept.push({
      startTime: breakTime.startTime,
      endTime: breakTime.endTime,
    });
  }

  return kept;
}

// Creates or updates the DoctorSchedule for a doctor from the
// availableDays/availableTime fields the admin form collects, so
// admin-added doctors (who have no user account and cannot use the
// self-service schedule page) still get bookable slots.
//
// An existing schedule keeps its consultationDurationMinutes and any
// breaks on days that remain working days. Empty availableDays means
// the doctor intentionally has no working days and produces an empty
// workingDays list. Unusable input is reported as "skipped" and never
// overwrites an existing schedule.
async function syncDoctorSchedule(doctor) {
  if (!doctor || !mongoose.isValidObjectId(doctor._id)) {
    return { status: "skipped", reason: "Doctor has no valid id." };
  }

  const dayIndexes = normalizeAvailableDays(doctor.availableDays);
  const hasRawDays =
    Array.isArray(doctor.availableDays) && doctor.availableDays.length > 0;

  if (hasRawDays && dayIndexes.length === 0) {
    return {
      status: "skipped",
      reason: `No recognised day names in availableDays: ${doctor.availableDays.join(", ")}`,
    };
  }

  let workingWindow = null;
  if (dayIndexes.length > 0) {
    workingWindow = parseAvailableTime(doctor.availableTime);
    if (!workingWindow) {
      return {
        status: "skipped",
        reason: `availableTime "${doctor.availableTime}" could not be parsed.`,
      };
    }
  }

  const existing = await DoctorSchedule.findOne({ doctor: doctor._id });
  const existingByDay = new Map(
    (existing?.workingDays || []).map((workingDay) => [
      workingDay.dayOfWeek,
      workingDay,
    ])
  );

  const workingDays = dayIndexes.map((dayOfWeek) => ({
    dayOfWeek,
    startTime: workingWindow.startTime,
    endTime: workingWindow.endTime,
    breaks: breaksInsideWindow(
      existingByDay.get(dayOfWeek)?.breaks,
      workingWindow.startTime,
      workingWindow.endTime
    ),
  }));

  const existingDuration = existing?.consultationDurationMinutes;
  const consultationDurationMinutes =
    Number.isInteger(existingDuration) &&
    existingDuration >= 5 &&
    existingDuration <= 240
      ? existingDuration
      : DEFAULT_DURATION_MINUTES;

  const schedule = await DoctorSchedule.findOneAndUpdate(
    { doctor: doctor._id },
    {
      doctor: doctor._id,
      timeZone: TIME_ZONE,
      consultationDurationMinutes,
      workingDays,
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return {
    status: existing ? "updated" : "created",
    schedule,
    workingDays,
  };
}

module.exports = {
  DEFAULT_DURATION_MINUTES,
  parseAvailableTime,
  normalizeAvailableDays,
  syncDoctorSchedule,
};
