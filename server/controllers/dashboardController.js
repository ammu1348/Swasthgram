const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const ChatHistory = require("../models/ChatHistory");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const HealthRecord = require("../models/HealthRecord");
const Medicine = require("../models/Medicine");
const User = require("../models/User");
const {
  getKolkataClock,
  timeToMinutes,
} = require("../utils/appointmentAvailability");

const DASHBOARD_ROLES = new Set(["patient", "doctor", "admin"]);
const ACTIVE_APPOINTMENT_FILTER = { status: { $ne: "Cancelled" } };

function getDashboardAppointmentDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)
    ? value.slice(0, 10)
    : null;
}

function getDashboardAppointmentTime(value) {
  if (typeof value !== "string") {
    return null;
  }
  const match = /^(\d{1,2}):([0-5]\d)/.exec(value);
  if (!match || Number(match[1]) > 23) {
    return null;
  }
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

async function getDashboardUser(req, res) {
  if (!req.user?.id || !mongoose.isValidObjectId(req.user.id)) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: user not found",
    });
    return null;
  }

  const user = await User.findById(req.user.id).select("_id role");
  if (!user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: user not found",
    });
    return null;
  }

  if (!DASHBOARD_ROLES.has(user.role)) {
    res.status(403).json({
      success: false,
      message: "Dashboard is not available for this role.",
    });
    return null;
  }

  return user;
}

function isUpcomingAppointment(appointment, clock) {
  const date = getDashboardAppointmentDate(appointment.date);
  const time = getDashboardAppointmentTime(appointment.time);
  const minutes = timeToMinutes(time);
  return (
    date &&
    date >= clock.date &&
    minutes !== null &&
    (date > clock.date || minutes >= clock.minutes)
  );
}

function formatPatientAppointment(appointment) {
  return {
    id: String(appointment._id),
    date: getDashboardAppointmentDate(appointment.date),
    time: getDashboardAppointmentTime(appointment.time),
    status: appointment.status,
    doctorName: appointment.doctor?.name || "Doctor",
    specialization: appointment.doctor?.specialization || "",
  };
}

function formatDoctorAppointment(appointment) {
  return {
    id: String(appointment._id),
    date: getDashboardAppointmentDate(appointment.date),
    time: getDashboardAppointmentTime(appointment.time),
    status: appointment.status,
    patientName: appointment.patient?.name || "Patient",
  };
}

function mergeActivity(groups, limit = 8) {
  return groups
    .flat()
    .sort(
      (left, right) =>
        new Date(right.occurredAt).getTime() -
        new Date(left.occurredAt).getTime()
    )
    .slice(0, limit);
}

async function getPatientStats(user, clock) {
  const [totalAppointments, healthRecords, medicines, appointments] =
    await Promise.all([
      Appointment.countDocuments({ patient: user._id }),
      HealthRecord.countDocuments({ patient: user._id }),
      Medicine.countDocuments({ patient: user._id }),
      Appointment.find({
        patient: user._id,
        ...ACTIVE_APPOINTMENT_FILTER,
        date: { $gte: clock.date },
      })
        .populate("doctor", "name specialization")
        .sort({ date: 1, time: 1 })
        .lean(),
    ]);

  const upcomingAppointments = appointments
    .filter((appointment) => isUpcomingAppointment(appointment, clock))
    .map(formatPatientAppointment);

  return {
    stats: {
      upcomingAppointments: upcomingAppointments.length,
      totalAppointments,
      healthRecords,
      medicines,
    },
    upcomingAppointments: upcomingAppointments.slice(0, 8),
  };
}

async function getDoctorStats(user, clock) {
  const doctor = await Doctor.findOne({ userId: user._id })
    .select("_id isVerified status")
    .lean();
  if (!doctor) {
    return {
      stats: {
        todaysAppointments: 0,
        upcomingAppointments: 0,
        totalAssignedPatients: 0,
        availabilityStatus: "Profile not linked",
      },
      todaysAppointments: [],
      upcomingAppointments: [],
    };
  }

  const [appointments, assignedPatients] = await Promise.all([
    Appointment.find({
      doctor: doctor._id,
      ...ACTIVE_APPOINTMENT_FILTER,
      date: { $gte: clock.date },
    })
      .populate("patient", "name")
      .sort({ date: 1, time: 1 })
      .lean(),
    Appointment.distinct("patient", {
      doctor: doctor._id,
      ...ACTIVE_APPOINTMENT_FILTER,
      patient: { $exists: true, $ne: null },
    }),
  ]);
  const todayAppointments = appointments.filter(
    (appointment) =>
      getDashboardAppointmentDate(appointment.date) === clock.date
  );
  const upcomingAppointments = appointments.filter((appointment) =>
    isUpcomingAppointment(appointment, clock)
  );

  return {
    stats: {
      todaysAppointments: todayAppointments.length,
      upcomingAppointments: upcomingAppointments.length,
      totalAssignedPatients: assignedPatients.length,
      availabilityStatus:
        doctor.isVerified === true ? doctor.status : "Not verified",
    },
    todaysAppointments: todayAppointments
      .slice(0, 8)
      .map(formatDoctorAppointment),
    upcomingAppointments: upcomingAppointments
      .slice(0, 8)
      .map(formatDoctorAppointment),
  };
}

async function getVerifiedDoctorCount() {
  const [approvedApplicationIds, verifiedWithoutApplication] =
    await Promise.all([
      DoctorApplication.distinct("_id", { status: "approved" }),
      Doctor.countDocuments({
        isVerified: true,
        $or: [{ applicationId: { $exists: false } }, { applicationId: null }],
      }),
    ]);

  const verifiedWithApprovedApplication = approvedApplicationIds.length
    ? await Doctor.countDocuments({
        isVerified: true,
        applicationId: { $in: approvedApplicationIds },
      })
    : 0;

  return verifiedWithoutApplication + verifiedWithApprovedApplication;
}

async function getAdminStats() {
  const [
    registeredPatients,
    verifiedDoctors,
    pendingDoctorApplications,
    totalAppointments,
  ] = await Promise.all([
    User.countDocuments({ role: "patient" }),
    getVerifiedDoctorCount(),
    DoctorApplication.countDocuments({ status: "pending" }),
    Appointment.countDocuments({}),
  ]);

  return {
    stats: {
      registeredPatients,
      verifiedDoctors,
      pendingDoctorApplications,
      totalAppointments,
    },
  };
}

async function getPatientActivity(user) {
  const [appointments, records, medicines, chats] = await Promise.all([
    Appointment.find({ patient: user._id })
      .select("date time status createdAt")
      .populate("doctor", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    HealthRecord.find({ patient: user._id })
      .select("recordDate createdAt")
      .sort({ recordDate: -1 })
      .limit(5)
      .lean(),
    Medicine.find({ patient: user._id })
      .select("medicineName createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    ChatHistory.find({ user: user._id })
      .select("title createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return mergeActivity([
    appointments.map((appointment) => ({
      type: "appointment",
      title: `Appointment with ${appointment.doctor?.name || "Doctor"}`,
      occurredAt: appointment.createdAt,
      date: getDashboardAppointmentDate(appointment.date),
      time: getDashboardAppointmentTime(appointment.time),
      status: appointment.status,
    })),
    records.map((record) => ({
      type: "healthRecord",
      title: "Health record added",
      occurredAt: record.recordDate || record.createdAt,
    })),
    medicines.map((medicine) => ({
      type: "medicine",
      title: `Medicine added: ${medicine.medicineName}`,
      occurredAt: medicine.createdAt,
    })),
    chats.map((chat) => ({
      type: "chat",
      title: `AI conversation: ${chat.title || "New conversation"}`,
      occurredAt: chat.createdAt,
    })),
  ]);
}

async function getDoctorActivity(user) {
  const doctor = await Doctor.findOne({ userId: user._id }).select("_id").lean();
  if (!doctor) {
    return [];
  }

  const appointments = await Appointment.find({ doctor: doctor._id })
    .select("date time status createdAt")
    .populate("patient", "name")
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  return appointments.map((appointment) => ({
    type: "appointment",
    title: `Appointment with ${appointment.patient?.name || "Patient"}`,
    occurredAt: appointment.createdAt,
    date: getDashboardAppointmentDate(appointment.date),
    time: getDashboardAppointmentTime(appointment.time),
    status: appointment.status,
  }));
}

async function getAdminActivity() {
  const [users, applications, appointments] = await Promise.all([
    User.find({})
      .select("name role createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    DoctorApplication.find({})
      .select("name status createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Appointment.find({})
      .select("date time status createdAt")
      .populate("patient", "name")
      .populate("doctor", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return mergeActivity([
    users.map((user) => ({
      type: "user",
      title: `New ${user.role} account: ${user.name}`,
      occurredAt: user.createdAt,
    })),
    applications.map((application) => ({
      type: "doctorApplication",
      title: `Doctor application ${application.status}: ${application.name}`,
      occurredAt: application.createdAt,
    })),
    appointments.map((appointment) => ({
      type: "appointment",
      title: `Appointment: ${appointment.patient?.name || "Patient"} with ${
        appointment.doctor?.name || "Doctor"
      }`,
      occurredAt: appointment.createdAt,
      date: getDashboardAppointmentDate(appointment.date),
      time: getDashboardAppointmentTime(appointment.time),
      status: appointment.status,
    })),
  ]);
}

const getDashboardStats = async (req, res) => {
  try {
    const user = await getDashboardUser(req, res);
    if (!user) {
      return;
    }

    const clock = getKolkataClock();
    const dashboard =
      user.role === "patient"
        ? await getPatientStats(user, clock)
        : user.role === "doctor"
          ? await getDoctorStats(user, clock)
          : await getAdminStats();

    return res.status(200).json({
      success: true,
      role: user.role,
      ...dashboard,
    });
  } catch (error) {
    console.error("DASHBOARD STATS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load dashboard statistics",
    });
  }
};

const getRecentActivity = async (req, res) => {
  try {
    const user = await getDashboardUser(req, res);
    if (!user) {
      return;
    }

    const activity =
      user.role === "patient"
        ? await getPatientActivity(user)
        : user.role === "doctor"
          ? await getDoctorActivity(user)
          : await getAdminActivity();

    return res.status(200).json({
      success: true,
      role: user.role,
      activity,
    });
  } catch (error) {
    console.error("RECENT ACTIVITY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load recent activity",
    });
  }
};

module.exports = {
  getDashboardStats,
  getRecentActivity,
};
