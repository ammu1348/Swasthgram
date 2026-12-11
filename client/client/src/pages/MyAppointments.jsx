import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";
import { formatDoctorName } from "../utils/doctorName";
import { usePolling } from "../hooks/usePolling";

let razorpayCheckoutPromise = null;

function loadRazorpayCheckout() {
  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }

  if (!razorpayCheckoutPromise) {
    razorpayCheckoutPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => {
        if (window.Razorpay) {
          resolve(window.Razorpay);
        } else {
          razorpayCheckoutPromise = null;
          reject(new Error("Razorpay checkout did not load."));
        }
      };
      script.onerror = () => {
        razorpayCheckoutPromise = null;
        reject(new Error("Razorpay checkout did not load."));
      };
      document.body.appendChild(script);
    });
  }

  return razorpayCheckoutPromise;
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
}

function formatAppointmentDate(value) {
  const date = String(value).slice(0, 10);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${date}T00:00:00+05:30`));
}

function getTodayInKolkata() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function getStatusBadgeClass(status) {
  if (status === "Confirmed") return "badge-green";
  if (status === "Cancelled") return "badge-red";
  if (status === "Pending") return "badge-amber";
  if (status === "Completed") return "badge-blue";
  return "badge-gray";
}

function getStatusIcon(status) {
  if (status === "Confirmed") return "✅";
  if (status === "Cancelled") return "✕";
  if (status === "Pending") return "⏳";
  if (status === "Completed") return "✔";
  return "•";
}

function MyAppointments() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [user] = useState(getStoredUser);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState("");
  const [reschedulingId, setReschedulingId] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const slotRequestId = useRef(0);
  const actionInFlightRef = useRef(false);
  const appointmentsEndpoint =
    user.role === "doctor"
      ? "doctor"
      : user.role === "admin"
        ? "admin"
        : "my";
  const canCancelAppointments =
    user.role === "patient" || user.role === "admin";
  const canRescheduleAppointments =
    user.role === "patient" || user.role === "admin";

  const getStatusLabel = (status) => {
    if (status === "Confirmed") return t("myAppointments.confirmed");
    if (status === "Cancelled") return t("myAppointments.cancelled");
    if (status === "Pending") return t("myAppointments.pending");
    if (status === "Completed") return t("myAppointments.completed");
    return status;
  };

  const fetchAppointments = useCallback(async (options = {}) => {
    const silent = options.silent === true;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${API_BASE_URL}/api/appointments/${appointmentsEndpoint}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setAppointments(response.data.appointments);
    } catch (error) {
      console.error(error);
      // Silent (polling) refreshes never interrupt the user with
      // an alert; the cards keep showing the last good data.
      if (!silent) {
        alert(
          error.response?.data?.message || t("myAppointments.loadFailed")
        );
      }
    } finally {
      setLoading(false);
    }
  }, [appointmentsEndpoint]);

  useEffect(() => {
    void Promise.resolve().then(fetchAppointments);
  }, [fetchAppointments]);

  // Real-time polling: silently refresh appointments every
  // 30 seconds so status/payment changes (doctor confirms,
  // webhook marks paid) appear without a manual refresh.
  // Skipped while the payment checkout is open, the reschedule
  // form is open, or a cancel/reschedule request is in flight,
  // so the list never changes under the user's fingers.
  const pollAppointments = useCallback(async () => {
    if (payingId || reschedulingId || actionInFlightRef.current) {
      return;
    }
    await fetchAppointments({ silent: true });
  }, [fetchAppointments, payingId, reschedulingId]);

  usePolling(pollAppointments, 30000);

  const handlePayAppointment = async (appointment) => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    setPayingId(appointment._id);

    try {
      const RazorpayCheckout = await loadRazorpayCheckout();
      const orderResponse = await axios.post(
        `${API_BASE_URL}/api/payments/orders`,
        { appointmentId: appointment._id },
        { headers }
      );
      const { orderId, amount, currency, keyId } = orderResponse.data;

      const checkout = new RazorpayCheckout({
        key: keyId,
        amount,
        currency,
        name: "SwasthGram",
        description: t("payment.description", {
          doctor: appointment.doctor?.name || "SwasthGram",
        }),
        order_id: orderId,
        prefill: {
          name: user.name || "",
          email: user.email || "",
        },
        theme: { color: "#16a34a" },
        modal: {
          ondismiss: () => {
            setPayingId("");
            alert(t("payment.cancelled"));
            void fetchAppointments();
          },
        },
        handler: async (paymentResponse) => {
          try {
            await axios.post(
              `${API_BASE_URL}/api/payments/verify`,
              paymentResponse,
              { headers }
            );
            alert(t("payment.success"));
          } catch (error) {
            console.error(error);
            alert(
              error.response?.data?.message || t("payment.verifyFailed")
            );
          } finally {
            setPayingId("");
            await fetchAppointments();
          }
        },
      });

      checkout.on("payment.failed", () => {
        setPayingId("");
        alert(t("payment.failed"));
        void fetchAppointments();
      });

      checkout.open();
    } catch (error) {
      console.error(error);
      setPayingId("");
      alert(error.response?.data?.message || t("payment.startFailed"));
    }
  };

  const handleCancelAppointment = async (id) => {
    const confirmCancel = window.confirm(
      t("myAppointments.cancelConfirm")
    );
    if (!confirmCancel) {
      return;
    }

    actionInFlightRef.current = true;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_BASE_URL}/api/appointments/cancel/${id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      alert(response.data.message);
      await fetchAppointments();
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message || t("myAppointments.cancelFailed")
      );
    } finally {
      actionInFlightRef.current = false;
    }
  };

  const openRescheduleForm = (appointment) => {
    slotRequestId.current += 1;
    setReschedulingId(appointment._id);
    setRescheduleDate("");
    setAvailableSlots([]);
    setSelectedSlot("");
  };

  const handleRescheduleDateChange = async (appointment, date) => {
    setRescheduleDate(date);
    setAvailableSlots([]);
    setSelectedSlot("");
    const requestId = ++slotRequestId.current;
    if (!date || !appointment.doctor?._id) {
      return;
    }

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/doctors/${appointment.doctor._id}/slots`,
        { params: { date } }
      );
      if (requestId === slotRequestId.current) {
        setAvailableSlots(response.data.slots);
      }
    } catch (error) {
      console.error(error);
      if (requestId === slotRequestId.current) {
        alert(error.response?.data?.message || t("myAppointments.slotsLoadFailed"));
      }
    }
  };

  const handleRescheduleAppointment = async (id) => {
    if (!rescheduleDate || !selectedSlot) {
      alert(t("myAppointments.chooseDateSlot"));
      return;
    }

    actionInFlightRef.current = true;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_BASE_URL}/api/appointments/reschedule/${id}`,
        { date: rescheduleDate, slot: selectedSlot },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      alert(response.data.message);
      setReschedulingId("");
      await fetchAppointments();
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message || t("myAppointments.rescheduleFailed")
      );
    } finally {
      actionInFlightRef.current = false;
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div
          className="loading-state flex-col gap-4"
          role="status"
          aria-live="polite"
        >
          <span
            aria-hidden="true"
            className="h-10 w-10 animate-spin rounded-full border-4 border-green-200 border-t-green-700"
          />
          <span>{t("myAppointments.loading")}</span>
        </div>
      </div>
    );
  }

  const pageTitle =
    user.role === "doctor"
      ? t("myAppointments.titleDoctor")
      : user.role === "admin"
        ? t("myAppointments.titleAdmin")
        : t("myAppointments.titleMy");

  if (appointments.length === 0) {
    return (
      <div className="page">
        <h1 className="page-title text-center"><span title="Live updates on" aria-label="Live updates on" className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-green-500 align-middle" />{pageTitle}</h1>
        <div className="empty-state mx-auto mt-8 max-w-xl">
          <div aria-hidden="true" className="text-6xl">
            📅
          </div>
          <h2 className="empty-state-title mt-4">
            {t("myAppointments.noAppointments")}
          </h2>
          <p className="empty-state-text">
            {t("myAppointments.noAppointmentsDesc")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/doctors")}
            className="btn btn-primary mt-6"
          >
            🩺 {t("appointment.viewDoctors")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title text-center">{pageTitle}</h1>
      <p className="page-subtitle text-center">
        <span title="Live updates on" aria-label="Live updates on" className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-green-500 align-middle" />
        {t("myAppointments.subtitle")}
      </p>

      <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-4 sm:gap-5">
        {appointments.map((appointment) => (
          <article
            key={appointment._id}
            className="card card-hover"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-50 text-2xl"
                >
                  👨‍⚕️
                </span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {formatDoctorName(appointment.doctor?.name)}
                  </h2>
                  {appointment.doctor?.specialization && (
                    <p className="text-sm text-gray-600">
                      {appointment.doctor.specialization}
                    </p>
                  )}
                  {user.role === "admin" && appointment.patient?.name && (
                    <p className="text-sm text-gray-600">
                      👤 {t("myAppointments.patient")}:{" "}
                      {appointment.patient.name}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`badge ${getStatusBadgeClass(appointment.status)}`}
                >
                  {getStatusIcon(appointment.status)}{" "}
                  {getStatusLabel(appointment.status)}
                </span>
                {appointment.paymentStatus === "paid" && (
                  <span className="badge badge-green">
                    {t("payment.paid")}
                  </span>
                )}
                {appointment.paymentStatus === "failed" &&
                  appointment.status !== "Cancelled" && (
                    <span className="badge badge-red">
                      {t("payment.paymentFailed")}
                    </span>
                  )}
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-2 text-base text-gray-700 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <span aria-hidden="true">🏥</span>
                <dd>{appointment.hospital}</dd>
              </div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true">📅</span>
                <dd>{formatAppointmentDate(appointment.date)}</dd>
              </div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true">🕐</span>
                <dd>
                  {appointment.time} {t("myAppointments.ist")}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
              {user.role === "patient" &&
                appointment.status === "Pending" &&
                appointment.paymentStatus !== "paid" && (
                  <button
                    type="button"
                    onClick={() => void handlePayAppointment(appointment)}
                    disabled={payingId === appointment._id}
                    className="btn btn-primary"
                  >
                    💳{" "}
                    {payingId === appointment._id
                      ? t("payment.processing")
                      : appointment.doctor?.fee
                        ? t("payment.pay", { fee: appointment.doctor.fee })
                        : t("payment.payNow")}
                  </button>
                )}
              {appointment.paymentStatus === "paid" && (
                <button
                  type="button"
                  onClick={() => navigate(`/receipt/${appointment._id}`)}
                  className="btn btn-secondary"
                >
                  🧾 {t("payment.viewReceipt")}
                </button>
              )}
              {user.role === "doctor" ? (
                appointment.status === "Confirmed" &&
                appointment.patient?._id ? (
                  <button
                    type="button"
                    onClick={() => {
                      const params = new URLSearchParams({
                        patientId: appointment.patient._id,
                        appointmentId: appointment._id,
                      });
                      navigate(`/prescriptions/new?${params.toString()}`);
                    }}
                    className="btn btn-primary"
                  >
                    📝 {t("myAppointments.issuePrescription")}
                  </button>
                ) : null
              ) : !canCancelAppointments ? null : appointment.status ===
                "Cancelled" ? (
                <button type="button" disabled className="btn btn-secondary">
                  {t("myAppointments.cancelled")}
                </button>
              ) : (
                <>
                  {canRescheduleAppointments && (
                    <button
                      type="button"
                      onClick={() => openRescheduleForm(appointment)}
                      className="btn btn-secondary"
                    >
                      🔄 {t("myAppointments.reschedule")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCancelAppointment(appointment._id)}
                    className="btn btn-danger-outline"
                  >
                    ✕ {t("common.cancel")}
                  </button>
                </>
              )}
            </div>

            {reschedulingId === appointment._id && (
              <div className="mt-4 flex flex-col gap-2 rounded-xl bg-green-50 p-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label
                    className="field-label"
                    htmlFor={`reschedule-date-${appointment._id}`}
                  >
                    {t("myAppointments.newDate")}
                  </label>
                  <input
                    id={`reschedule-date-${appointment._id}`}
                    type="date"
                    min={getTodayInKolkata()}
                    value={rescheduleDate}
                    onChange={(event) =>
                      void handleRescheduleDateChange(
                        appointment,
                        event.target.value
                      )
                    }
                    className="input"
                  />
                </div>
                <div className="flex-1">
                  <label
                    className="field-label"
                    htmlFor={`reschedule-slot-${appointment._id}`}
                  >
                    {t("myAppointments.newTime")}
                  </label>
                  <select
                    id={`reschedule-slot-${appointment._id}`}
                    value={selectedSlot}
                    onChange={(event) => setSelectedSlot(event.target.value)}
                    disabled={availableSlots.length === 0}
                    className="input"
                  >
                    <option value="">{t("myAppointments.selectSlot")}</option>
                    {availableSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot} IST
                      </option>
                    ))}
                  </select>
                  {rescheduleDate && availableSlots.length === 0 && (
                    <span className="hint-text">
                      {t("appointment.noSlots")}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleRescheduleAppointment(appointment._id)
                  }
                  disabled={!rescheduleDate || !selectedSlot}
                  className="btn btn-primary"
                >
                  ✅ {t("myAppointments.confirmNewTime")}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

export default MyAppointments;
