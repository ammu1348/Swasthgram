const TIME_ZONE = "Asia/Kolkata";
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function timeToMinutes(value) {
  if (typeof value !== "string" || !TIME_PATTERN.test(value)) {
    return null;
  }
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  const hours = Math.floor(value / 60)
    .toString()
    .padStart(2, "0");
  const minutes = (value % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { value, dayOfWeek: date.getUTCDay() };
}

function getKolkataClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes:
      Number(values.hour) * 60 +
      Number(values.minute) +
      Number(values.second) / 60,
  };
}

function getAppointmentDate(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  return null;
}

function getAppointmentTime(value) {
  if (typeof value !== "string") {
    return null;
  }
  const match = /^(\d{1,2}):([0-5]\d)/.exec(value);
  if (!match || Number(match[1]) > 23) {
    return null;
  }
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function appointmentQuery(doctorId, date) {
  return {
    doctor: doctorId,
    status: { $ne: "Cancelled" },
    $or: [{ date }, { date: { $regex: `^${date}T` } }],
  };
}

function generateAvailableSlots(
  schedule,
  date,
  appointments = [],
  now = new Date()
) {
  const day = parseDate(date);
  const kolkataNow = getKolkataClock(now);
  const duration = schedule?.consultationDurationMinutes;
  if (
    !day ||
    date < kolkataNow.date ||
    !Number.isInteger(duration) ||
    duration < 5 ||
    !Array.isArray(schedule.workingDays)
  ) {
    return [];
  }

  const bookedRanges = appointments
    .filter(
      (appointment) =>
        appointment.status !== "Cancelled" &&
        getAppointmentDate(appointment.date) === date
    )
    .map((appointment) => {
      const time = getAppointmentTime(appointment.time);
      const start = time ? timeToMinutes(time) : null;
      return start === null ? null : { start, end: start + duration };
    })
    .filter(Boolean);
  const slots = [];
  const seenSlots = new Set();
  const days = schedule.workingDays.filter(
    (workingDay) => workingDay.dayOfWeek === day.dayOfWeek
  );
  const occupiedSlots = [];

  for (const workingDay of days) {
    const start = timeToMinutes(workingDay.startTime);
    const end = timeToMinutes(workingDay.endTime);
    if (start === null || end === null || start >= end) {
      continue;
    }

    const breaks = (workingDay.breaks || [])
      .map((breakTime) => ({
        start: timeToMinutes(breakTime.startTime),
        end: timeToMinutes(breakTime.endTime),
      }))
      .filter((breakTime) => breakTime.start !== null && breakTime.end !== null);

    for (let slotStart = start; slotStart + duration <= end; ) {
      const slotEnd = slotStart + duration;
      const slot = minutesToTime(slotStart);
      const overlappingBreak = breaks.find(
        (breakTime) => slotStart < breakTime.end && slotEnd > breakTime.start
      );
      if (overlappingBreak) {
        slotStart = Math.max(slotStart + 1, overlappingBreak.end);
        continue;
      }

      if (
        (date === kolkataNow.date && slotStart < kolkataNow.minutes) ||
        bookedRanges.some(
          (booked) => slotStart < booked.end && slotEnd > booked.start
        ) ||
        seenSlots.has(slot) ||
        occupiedSlots.some(
          (occupied) => slotStart < occupied.end && slotEnd > occupied.start
        )
      ) {
        slotStart += duration;
        continue;
      }

      seenSlots.add(slot);
      occupiedSlots.push({ start: slotStart, end: slotEnd });
      slots.push(slot);
      slotStart += duration;
    }
  }

  return slots.sort();
}

module.exports = {
  TIME_ZONE,
  TIME_PATTERN,
  timeToMinutes,
  parseDate,
  getKolkataClock,
  appointmentQuery,
  generateAvailableSlots,
};
