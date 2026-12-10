const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const DoctorSchedule = require("../models/DoctorSchedule");
const doctorRoutes = require("../routes/doctorRoutes");

test("doctor schedule model rejects duplicate weekday windows", () => {
  const schedule = new DoctorSchedule({
    doctor: "507f1f77bcf86cd799439011",
    timeZone: "Asia/Kolkata",
    consultationDurationMinutes: 30,
    workingDays: [
      {
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "12:00",
        breaks: [],
      },
      {
        dayOfWeek: 1,
        startTime: "11:00",
        endTime: "14:00",
        breaks: [],
      },
    ],
  });

  assert.ok(schedule.validateSync()?.errors.workingDays);
});

function request(port, method, path, token, body) {
  return new Promise((resolve, reject) => {
    const bodyText = body === undefined ? null : JSON.stringify(body);
    const headers = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (bodyText) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(bodyText);
    }

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method,
        path,
        headers,
      },
      (res) => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          responseBody += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            body: responseBody ? JSON.parse(responseBody) : null,
          });
        });
      }
    );

    req.on("error", reject);
    if (bodyText) {
      req.write(bodyText);
    }
    req.end();
  });
}

function dateForWeekday(targetDay) {
  const date = new Date(Date.UTC(2099, 0, 1));
  while (date.getUTCDay() !== targetDay) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date.toISOString().slice(0, 10);
}

test("doctor schedule routes enforce access and expose only valid available slots", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalDoctorFindById = Doctor.findById;
  const originalApplicationFindById = DoctorApplication.findById;
  const originalScheduleFindOne = DoctorSchedule.findOne;
  const originalScheduleFindOneAndUpdate = DoctorSchedule.findOneAndUpdate;
  const originalAppointmentFind = Appointment.find;
  const scheduleStore = {};
  const appointmentQueries = [];
  const doctors = {
    "doctor-1": {
      _id: "doctor-1",
      userId: "doctor-user-1",
      name: "Verified Doctor",
      specialization: "General",
      isVerified: true,
      status: "Available",
    },
    "doctor-2": {
      _id: "doctor-2",
      userId: "doctor-user-2",
      name: "Another Doctor",
      specialization: "Cardiology",
      isVerified: true,
      status: "Available",
    },
    "doctor-unverified": {
      _id: "doctor-unverified",
      userId: "doctor-user-unverified",
      isVerified: false,
      status: "Available",
    },
    "doctor-unavailable": {
      _id: "doctor-unavailable",
      userId: "doctor-user-unavailable",
      name: "Unavailable Doctor",
      isVerified: true,
      status: "Unavailable",
    },
    "doctor-no-schedule": {
      _id: "doctor-no-schedule",
      userId: "doctor-user-no-schedule",
      name: "Doctor Without Schedule",
      isVerified: true,
      status: "Available",
    },
    "doctor-unapproved-application": {
      _id: "doctor-unapproved-application",
      applicationId: "application-pending",
      isVerified: true,
      status: "Available",
    },
  };

  process.env.JWT_SECRET = "doctor-schedule-test-secret";
  Doctor.findById = async (id) => doctors[id] || null;
  DoctorApplication.findById = async (id) => ({
    status: id === "application-pending" ? "pending" : "approved",
  });
  DoctorSchedule.findOne = async ({ doctor }) => scheduleStore[doctor] || null;
  DoctorSchedule.findOneAndUpdate = async (filter, update) => {
    scheduleStore[filter.doctor] = {
      _id: `schedule-${filter.doctor}`,
      ...update,
    };
    return scheduleStore[filter.doctor];
  };
  Appointment.find = async (query) => {
    appointmentQueries.push(query);
    return [
      { date: query.$or[0].date, time: "09:15", status: "Pending" },
      {
        date: `${query.$or[0].date}T00:00:00.000Z`,
        time: "11:00",
        status: "Confirmed",
      },
      { date: query.$or[0].date, time: "10:30", status: "Cancelled" },
    ];
  };

  const app = express();
  app.use(express.json());
  app.use("/api/doctors", doctorRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    Doctor.findById = originalDoctorFindById;
    DoctorApplication.findById = originalApplicationFindById;
    DoctorSchedule.findOne = originalScheduleFindOne;
    DoctorSchedule.findOneAndUpdate = originalScheduleFindOneAndUpdate;
    Appointment.find = originalAppointmentFind;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const doctorToken = jwt.sign(
    { id: "doctor-user-1", role: "doctor" },
    process.env.JWT_SECRET
  );
  const otherDoctorToken = jwt.sign(
    { id: "doctor-user-2", role: "doctor" },
    process.env.JWT_SECRET
  );
  const unverifiedDoctorToken = jwt.sign(
    { id: "doctor-user-unverified", role: "doctor" },
    process.env.JWT_SECRET
  );
  const patientToken = jwt.sign(
    { id: "patient-1", role: "patient" },
    process.env.JWT_SECRET
  );
  const adminToken = jwt.sign(
    { id: "admin-1", role: "admin" },
    process.env.JWT_SECRET
  );
  const scheduleInput = {
    doctor: "doctor-2",
    timeZone: "UTC",
    consultationDurationMinutes: 30,
    workingDays: [
      {
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "12:00",
        breaks: [{ startTime: "10:00", endTime: "10:30" }],
      },
    ],
  };

  assert.equal(
    (
      await request(
        port,
        "PUT",
        "/api/doctors/doctor-1/schedule",
        null,
        scheduleInput
      )
    ).status,
    401
  );
  assert.equal(
    (
      await request(
        port,
        "PUT",
        "/api/doctors/doctor-1/schedule",
        patientToken,
        scheduleInput
      )
    ).status,
    403
  );
  assert.equal(
    (
      await request(
        port,
        "PUT",
        "/api/doctors/doctor-2/schedule",
        doctorToken,
        scheduleInput
      )
    ).status,
    403
  );
  assert.equal(
    (
      await request(
        port,
        "PUT",
        "/api/doctors/doctor-unverified/schedule",
        unverifiedDoctorToken,
        scheduleInput
      )
    ).status,
    403
  );

  const emptySchedule = await request(
    port,
    "GET",
    "/api/doctors/doctor-1/schedule",
    doctorToken
  );
  assert.equal(emptySchedule.status, 200);
  assert.equal(emptySchedule.body.schedule.workingDays.length, 0);
  assert.equal(emptySchedule.body.schedule.timeZone, "Asia/Kolkata");

  const ownerSave = await request(
    port,
    "PUT",
    "/api/doctors/doctor-1/schedule",
    doctorToken,
    scheduleInput
  );
  assert.equal(ownerSave.status, 200);
  assert.equal(scheduleStore["doctor-1"].doctor, "doctor-1");
  assert.equal(scheduleStore["doctor-1"].timeZone, "Asia/Kolkata");

  const overlappingSchedule = await request(
    port,
    "PUT",
    "/api/doctors/doctor-1/schedule",
    doctorToken,
    {
      consultationDurationMinutes: 30,
      workingDays: [
        {
          dayOfWeek: 1,
          startTime: "09:00",
          endTime: "12:00",
          breaks: [],
        },
        {
          dayOfWeek: 1,
          startTime: "11:00",
          endTime: "14:00",
          breaks: [],
        },
      ],
    }
  );
  assert.equal(overlappingSchedule.status, 400);

  const overlappingBreaks = await request(
    port,
    "PUT",
    "/api/doctors/doctor-1/schedule",
    doctorToken,
    {
      consultationDurationMinutes: 30,
      workingDays: [
        {
          dayOfWeek: 1,
          startTime: "09:00",
          endTime: "14:00",
          breaks: [
            { startTime: "10:00", endTime: "11:00" },
            { startTime: "10:30", endTime: "11:30" },
          ],
        },
      ],
    }
  );
  assert.equal(overlappingBreaks.status, 400);

  const adminSave = await request(
    port,
    "PUT",
    "/api/doctors/doctor-2/schedule",
    adminToken,
    scheduleInput
  );
  assert.equal(adminSave.status, 200);
  assert.equal(scheduleStore["doctor-2"].doctor, "doctor-2");

  const weekday = 1;
  const futureDate = dateForWeekday(weekday);
  const workDay = {
    dayOfWeek: weekday,
    startTime: "09:00",
    endTime: "12:00",
    breaks: [{ startTime: "10:00", endTime: "10:30" }],
  };
  scheduleStore["doctor-1"].workingDays = [workDay, { ...workDay }];

  const availableSlots = await request(
    port,
    "GET",
    `/api/doctors/doctor-1/slots?date=${futureDate}`,
    null
  );
  assert.equal(availableSlots.status, 200);
  assert.equal(availableSlots.body.timeZone, "Asia/Kolkata");
  assert.deepEqual(availableSlots.body.slots, [
    "10:30",
    "11:30",
  ]);
  assert.equal(
    new Set(availableSlots.body.slots).size,
    availableSlots.body.slots.length
  );
  assert.equal(appointmentQueries.length, 1);
  assert.equal(appointmentQueries[0].status.$ne, "Cancelled");

  const pastSlots = await request(
    port,
    "GET",
    "/api/doctors/doctor-1/slots?date=2000-01-03",
    null
  );
  assert.equal(pastSlots.status, 200);
  assert.deepEqual(pastSlots.body.slots, []);

  const unverifiedSlots = await request(
    port,
    "GET",
    `/api/doctors/doctor-unverified/slots?date=${futureDate}`,
    null
  );
  assert.equal(unverifiedSlots.status, 404);

  const unapprovedApplicationSlots = await request(
    port,
    "GET",
    `/api/doctors/doctor-unapproved-application/slots?date=${futureDate}`,
    null
  );
  assert.equal(unapprovedApplicationSlots.status, 404);

  const unavailableSlots = await request(
    port,
    "GET",
    `/api/doctors/doctor-unavailable/slots?date=${futureDate}`,
    null
  );
  assert.equal(unavailableSlots.status, 200);
  assert.deepEqual(unavailableSlots.body.slots, []);

  const invalidDate = await request(
    port,
    "GET",
    "/api/doctors/doctor-1/slots?date=2099-02-30",
    null
  );
  assert.equal(invalidDate.status, 400);

  const noScheduleSlots = await request(
    port,
    "GET",
    `/api/doctors/doctor-no-schedule/slots?date=${futureDate}`,
    null
  );
  assert.equal(noScheduleSlots.status, 200);
  assert.deepEqual(noScheduleSlots.body.slots, []);
});
