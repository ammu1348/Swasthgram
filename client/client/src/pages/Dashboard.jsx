import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import {
  API_BASE_URL,
  clearAuthSession,
  logoutFromFirebase,
} from "../components/firebaseAuth";
import { formatDoctorName } from "../utils/doctorName";
import { usePolling } from "../hooks/usePolling";

function formatActivityDate(value) {
  if (!value) {
    return "";
  }
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function Dashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const [dashboard, setDashboard] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [error, setError] = useState("");
  const [activityError, setActivityError] = useState("");

  const loadDashboard = useCallback(async (options = {}) => {
    const silent = options.silent === true;
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    // Silent (polling) refreshes keep the current cards visible:
    // no loading flash and no error banner over good data.
    if (!silent) {
      setLoading(true);
      setActivityLoading(true);
      setError("");
      setActivityError("");
    }

    const [statsResult, activityResult] = await Promise.allSettled([
      axios.get(`${API_BASE_URL}/api/dashboard/stats`, { headers }),
      axios.get(`${API_BASE_URL}/api/dashboard/activity`, { headers }),
    ]);

    if (statsResult.status === "fulfilled") {
      setDashboard(statsResult.value.data);
      setError("");
    } else {
      console.error("Dashboard Stats Error:", statsResult.reason);
      if (!silent) {
        setError(
          statsResult.reason.response?.data?.message ||
            t("dashboard.loadFailed")
        );
      }
    }

    if (activityResult.status === "fulfilled") {
      setActivity(activityResult.value.data.activity || []);
      setActivityError("");
    } else {
      console.error("Dashboard Activity Error:", activityResult.reason);
      if (!silent) {
        setActivityError(
          activityResult.reason.response?.data?.message ||
            t("dashboard.loadActivityFailed")
        );
      }
    }

    if (!silent) {
      setLoading(false);
      setActivityLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(loadDashboard);
  }, [loadDashboard]);

  // Real-time polling: silently refresh stats/activity every
  // 60 seconds (2 requests per poll = 30 requests / 15 min,
  // well under the backend rate limit).
  const pollDashboard = useCallback(async () => {
    await loadDashboard({ silent: true });
  }, [loadDashboard]);

  usePolling(pollDashboard, 60000);

  // Logout
  const handleLogout = async () => {
    await logoutFromFirebase().catch(() => {});
    clearAuthSession();
    navigate("/login");
  };

  const role = dashboard?.role;
  const stats = dashboard?.stats || {};
  const statCards =
    role === "patient"
      ? [
          {
            title: t("dashboard.statUpcoming"),
            value: stats.upcomingAppointments,
            icon: "📅",
            color: "text-blue-700",
          },
          {
            title: t("dashboard.statTotal"),
            value: stats.totalAppointments,
            icon: "📋",
            color: "text-indigo-700",
          },
          {
            title: t("dashboard.statHealthRecords"),
            value: stats.healthRecords,
            icon: "🩺",
            color: "text-teal-700",
          },
          {
            title: t("dashboard.statMedicines"),
            value: stats.medicines,
            icon: "💊",
            color: "text-orange-700",
          },
        ]
      : role === "doctor"
        ? [
            {
              title: t("dashboard.statTodays"),
              value: stats.todaysAppointments,
              icon: "📅",
              color: "text-blue-700",
            },
            {
              title: t("dashboard.statUpcoming"),
              value: stats.upcomingAppointments,
              icon: "📋",
              color: "text-indigo-700",
            },
            {
              title: t("dashboard.statAssignedPatients"),
              value: stats.totalAssignedPatients,
              icon: "👥",
              color: "text-teal-700",
            },
            {
              title: t("dashboard.statAvailability"),
              value: stats.availabilityStatus,
              icon: "🩺",
              color: "text-green-700",
            },
          ]
        : role === "admin"
          ? [
              {
                title: t("dashboard.statRegisteredPatients"),
                value: stats.registeredPatients,
                icon: "👥",
                color: "text-blue-700",
              },
              {
                title: t("dashboard.statVerifiedDoctors"),
                value: stats.verifiedDoctors,
                icon: "👨‍⚕️",
                color: "text-green-700",
              },
              {
                title: t("dashboard.statPendingApplications"),
                value: stats.pendingDoctorApplications,
                icon: "📝",
                color: "text-orange-700",
              },
              {
                title: t("dashboard.statTotal"),
                value: stats.totalAppointments,
                icon: "📅",
                color: "text-indigo-700",
              },
            ]
          : [];

  // Dashboard navigation
  const menuItems = [
    {
      title: t("dashboard.menuAbdmScanRegister"),
      description: t("dashboard.menuAbdmScanRegisterDesc"),
      icon: "🪪",
      path: "/abdm/scan-register",
      color: "bg-teal-50",
    },
    {
      title: t("dashboard.menuAbdmScanPay"),
      description: t("dashboard.menuAbdmScanPayDesc"),
      icon: "💳",
      path: "/abdm/scan-pay",
      color: "bg-orange-50",
    },
    {
      title: t("dashboard.menuNearby"),
      description: t("dashboard.menuNearbyDesc"),
      icon: "📍",
      path: "/nearby-healthcare",
      color: "bg-green-50",
    },
    {
      title: t("dashboard.menuBook"),
      description: t("dashboard.menuBookDesc"),
      icon: "📅",
      path: "/doctors",
      color: "bg-blue-50",
    },
    {
      title: t("dashboard.menuMyAppointments"),
      description: t("dashboard.menuMyAppointmentsDesc"),
      icon: "📋",
      path: "/my-appointments",
      color: "bg-indigo-50",
    },
    {
      title: t("dashboard.menuNotifications"),
      description: t("dashboard.menuNotificationsDesc"),
      icon: "🔔",
      path: "/notifications",
      color: "bg-amber-50",
    },
    {
      title: t("dashboard.menuAiAssistant"),
      description: t("dashboard.menuAiAssistantDesc"),
      icon: "🤖",
      path: "/ai-chatbot",
      color: "bg-purple-50",
    },
    {
      title: t("dashboard.menuSymptomChecker"),
      description: t("dashboard.menuSymptomCheckerDesc"),
      icon: "🩺",
      path: "/symptom-checker",
      color: "bg-rose-50",
    },
    {
      title: t("dashboard.menuAiHistory"),
      description: t("dashboard.menuAiHistoryDesc"),
      icon: "🧠",
      path: "/ai-history",
      color: "bg-violet-50",
    },
    {
      title: t("dashboard.menuHealthRecords"),
      description: t("dashboard.menuHealthRecordsDesc"),
      icon: "🩺",
      path: "/health-records",
      color: "bg-teal-50",
    },
    {
      title: t("dashboard.menuMedicines"),
      description: t("dashboard.menuMedicinesDesc"),
      icon: "💊",
      path: "/medicines",
      color: "bg-orange-50",
    },
    {
      title: t("dashboard.menuEmergency"),
      description: t("dashboard.menuEmergencyDesc"),
      icon: "🚑",
      path: "/emergency",
      color: "bg-red-50",
    },
    {
      title: t("dashboard.menuTelemedicine"),
      description: t("dashboard.menuTelemedicineDesc"),
      icon: "📹",
      path: "/telemedicine",
      color: "bg-pink-50",
    },
    {
      title: t("dashboard.menuProfile"),
      description: t("dashboard.menuProfileDesc"),
      icon: "👤",
      path: "/profile",
      color: "bg-gray-100",
    },
  ];

  if (role === "doctor") {
    menuItems.push({
      title: t("dashboard.menuDoctorProfile"),
      description: t("dashboard.menuDoctorProfileDesc"),
      icon: "👨‍⚕️",
      path: "/my-doctor-profile",
      color: "bg-green-50",
    });
  }

  if (role === "admin") {
    menuItems.push({
      title: t("dashboard.menuAdminPanel"),
      description: t("dashboard.menuAdminPanelDesc"),
      icon: "🛠️",
      path: "/admin",
      color: "bg-gray-100",
    });
    menuItems.push({
      title: t("dashboard.menuAddDoctor"),
      description: t("dashboard.menuAddDoctorDesc"),
      icon: "➕",
      path: "/add-doctor",
      color: "bg-yellow-50",
    });
  }

  const appointmentSections =
    role === "patient"
      ? [
          {
            title: t("dashboard.statUpcoming"),
            appointments: dashboard?.upcomingAppointments || [],
            personLabel: t("dashboard.doctor"),
          },
        ]
      : role === "doctor"
        ? [
            {
              title: t("dashboard.statTodays"),
              appointments: dashboard?.todaysAppointments || [],
              personLabel: t("dashboard.patient"),
            },
            {
              title: t("dashboard.statUpcoming"),
              appointments: dashboard?.upcomingAppointments || [],
              personLabel: t("dashboard.patient"),
            },
          ]
        : [];

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-green-800 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              🌿 SwasthGram
            </h1>
            <p className="text-sm text-green-100">
              {t("dashboard.headerSubtitle")}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-danger"
          >
            {t("common.logout")}
          </button>
        </div>
      </header>

      <main className="page">

        {/* Welcome */}
        <section className="card mb-8">
          <p className="font-medium text-green-700">
            {t("dashboard.welcomeBack")}
          </p>

          <h2 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
            {t("dashboard.hello", {
              name: user?.name || t("dashboard.defaultUser"),
            })}
          </h2>

          <p className="mt-2 text-base text-gray-600">
            <span title="Live updates on" aria-label="Live updates on" className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-green-500 align-middle" />
            {t("dashboard.manageTagline")}
          </p>

          {user?.email && (
            <p className="mt-3 text-sm text-gray-600">
              {user.email}
            </p>
          )}
        </section>

        {/* Statistics */}
        <section className="mb-10">
          <h2 className="section-title mb-5">
            {role === "admin"
              ? t("dashboard.platformOverview")
              : role === "doctor"
                ? t("dashboard.practiceOverview")
                : t("dashboard.yourOverview")}
          </h2>

          {loading ? (
            <div className="loading-state card">
              {t("dashboard.loadingMetrics")}
            </div>
          ) : error ? (
            <div className="alert-error">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="btn btn-danger btn-sm mt-3"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : statCards.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">
                {t("dashboard.unavailable")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statCards.map((item) => (
                <div
                  key={item.title}
                  className="card"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-gray-600">{item.title}</p>
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-50 text-2xl"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                  </div>
                  <p className={`mt-4 text-3xl font-bold ${item.color}`}>
                    {item.value ?? "—"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {appointmentSections.length > 0 && (
          <section className="mb-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {appointmentSections.map((section) => (
              <div
                key={section.title}
                className="card"
              >
                <h2 className="mb-4 text-xl font-bold text-gray-900">
                  {section.title}
                </h2>
                {loading ? (
                  <p className="text-base text-gray-600">{t("dashboard.loadingAppointments")}</p>
                ) : error ? (
                  <p className="text-base text-red-700">{error}</p>
                ) : section.appointments.length === 0 ? (
                  <p className="text-base text-gray-600">{t("dashboard.noAppointments")}</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {section.appointments.map((appointment) => (
                      <li
                        key={appointment.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <p className="text-base font-semibold text-gray-900">
                            {section.personLabel}:{" "}
                            {appointment.doctorName
                              ? formatDoctorName(appointment.doctorName)
                              : appointment.patientName}
                          </p>
                          {appointment.specialization && (
                            <p className="text-sm text-gray-600">
                              {appointment.specialization}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-sm text-gray-600">
                          <p>{appointment.date}</p>
                          <p>{appointment.time} IST</p>
                          {appointment.status && (
                            <span
                              className={`badge mt-1 ${
                                appointment.status === "Confirmed"
                                  ? "badge-green"
                                  : appointment.status === "Pending"
                                    ? "badge-amber"
                                    : appointment.status === "Cancelled"
                                      ? "badge-red"
                                      : "badge-blue"
                              }`}
                            >
                              {appointment.status}
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        <section className="card mb-10">
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            {t("dashboard.recentActivity")}
          </h2>
          {activityLoading ? (
            <p className="text-base text-gray-600">{t("dashboard.loadingActivity")}</p>
          ) : activityError ? (
            <div className="alert-error">
              <p>{activityError}</p>
              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="btn btn-danger btn-sm mt-3"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : activity.length === 0 ? (
            <p className="text-base text-gray-600">{t("dashboard.noActivity")}</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {activity.map((item, index) => (
                <li
                  key={`${item.type}-${item.occurredAt}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <span className="text-base text-gray-900">{item.title}</span>
                  <time
                    className="text-sm text-gray-600"
                    dateTime={item.occurredAt}
                  >
                    {formatActivityDate(item.occurredAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Healthcare Services */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className="section-title">
              {t("dashboard.servicesTitle")}
            </h2>
            <p className="section-subtitle">
              {t("dashboard.servicesSubtitle")}
            </p>
          </div>

          {/* Nearby Healthcare Highlight */}
          <button
            type="button"
            onClick={() => navigate("/nearby-healthcare")}
            className="mb-6 w-full rounded-2xl bg-gradient-to-r from-green-800 to-green-600 p-6 text-left text-white transition hover:shadow-lg sm:p-8"
          >
            <span className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
              <span>
                <span className="block text-sm font-medium text-green-100">
                  {t("dashboard.exploreNearYou")}
                </span>

                <span className="mt-2 block text-2xl font-bold sm:text-3xl">
                  📍 {t("dashboard.nearbyHealthcare")}
                </span>

                <span className="mt-2 block max-w-lg text-base text-green-100">
                  {t("dashboard.nearbyDesc")}
                </span>

                <span className="mt-5 block text-base font-semibold">
                  {t("dashboard.exploreMap")}
                </span>
              </span>

              <span className="text-7xl" aria-hidden="true">
                🏥
              </span>
            </span>
          </button>

          {/* Navigation Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {menuItems.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => navigate(item.path)}
                className="card card-hover text-left"
              >
                <span className="mb-3 flex items-center gap-3">
                  <span
                    className={`${item.color} flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>

                  <span className="text-lg font-bold text-gray-900">
                    {item.title}
                  </span>
                </span>

                <span className="block text-base leading-relaxed text-gray-600">
                  {item.description}
                </span>

                <span className="mt-4 block text-base font-semibold text-green-700">
                  {t("dashboard.open")}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t py-6 text-center text-sm text-gray-600">
          {t("dashboard.footer", { year: new Date().getFullYear() })}
        </footer>

      </main>
    </div>
  );
}

export default Dashboard;
