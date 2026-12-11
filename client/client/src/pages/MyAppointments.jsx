import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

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
  return "badge-gray";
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
    return status;
  };

  const fetchAppointments = useCallback(async () => {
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
      alert(
        error.response?.data?.message || t("myAppointments.loadFailed")
      );
    } finally {
      setLoading(false);
    }
  }, [appointmentsEndpoint]);

  useEffect(() => {
    void Promise.resolve().then(fetchAppointments);
  }, [fetchAppointments]);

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
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">
          {t("myAppointments.loading")}
        </div>
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="page">
        <div className="empty-state">
          <h2 className="empty-state-title">
            {t("myAppointments.noAppointments")}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/doctors")}
            className="btn btn-primary mt-6"
          >
            📅 {t("appointment.viewDoctors")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title text-center">
        {user.role === "doctor"
          ? t("myAppointments.titleDoctor")
          : user.role === "admin"
            ? t("myAppointments.titleAdmin")
            : t("myAppointments.titleMy")}
      </h1>

      <div className="table-wrap mt-8">
        <table className="table-base">
          <thead>
            <tr>
              {user.role === "admin" && <th>{t("myAppointments.patient")}</th>}
              <th>{t("myAppointments.hospital")}</th>
              <th>{t("myAppointments.doctor")}</th>
              <th>{t("myAppointments.date")}</th>
              <th>{t("myAppointments.time")}</th>
              <th>{t("myAppointments.status")}</th>
              <th>{t("myAppointments.action")}</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((appointment) => (
              <tr key={appointment._id}>
                {user.role === "admin" && (
                  <td>{appointment.patient?.name}</td>
                )}
                <td>{appointment.hospital}</td>
                <td>{appointment.doctor?.name}</td>
                <td>
                  {formatAppointmentDate(appointment.date)}
                </td>
                <td>{appointment.time}</td>
                <td>
                  <div className="flex flex-col items-start gap-2">
                    <span
                      className={`badge ${getStatusBadgeClass(appointment.status)}`}
                    >
                      {getStatusLabel(appointment.status)}
                    </span>
                    {appointment.paymentStatus === "paid" && (
                      <>
                        <span className="badge badge-green">
                          {t("payment.paid")}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/receipt/${appointment._id}`)
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          🧾 {t("payment.viewReceipt")}
                        </button>
                      </>
                    )}
                    {appointment.paymentStatus === "failed" &&
                      appointment.status !== "Cancelled" && (
                        <span className="badge badge-red">
                          {t("payment.paymentFailed")}
                        </span>
                      )}
                  </div>
                </td>
                <td>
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
                        className="btn btn-primary btn-sm"
                      >
                        📝 {t("myAppointments.issuePrescription")}
                      </button>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )
                  ) : !canCancelAppointments ? (
                    <span className="text-gray-600">—</span>
                  ) : appointment.status === "Cancelled" ? (
                    <button
                      type="button"
                      disabled
                      className="btn btn-sm"
                    >
                      {t("myAppointments.cancelled")}
                    </button>
                  ) : (
                    <div className="flex flex-col items-start gap-2">
                      {user.role === "patient" &&
                        appointment.status === "Pending" &&
                        appointment.paymentStatus !== "paid" && (
                          <button
                            type="button"
                            onClick={() =>
                              void handlePayAppointment(appointment)
                            }
                            disabled={payingId === appointment._id}
                            className="btn btn-primary btn-sm"
                          >
                            💳{" "}
                            {payingId === appointment._id
                              ? t("payment.processing")
                              : appointment.doctor?.fee
                                ? t("payment.pay", {
                                    fee: appointment.doctor.fee,
                                  })
                                : t("payment.payNow")}
                          </button>
                        )}
                      {canRescheduleAppointments && (
                        <button
                          type="button"
                          onClick={() => openRescheduleForm(appointment)}
                          className="btn btn-secondary btn-sm"
                        >
                          🔄 {t("myAppointments.reschedule")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCancelAppointment(appointment._id)}
                        className="btn btn-danger-outline btn-sm"
                      >
                        ✕ {t("common.cancel")}
                      </button>
                      {reschedulingId === appointment._id && (
                        <div className="flex min-w-56 flex-col gap-2">
                          <input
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
                            aria-label={t("myAppointments.newDate")}
                          />
                          <select
                            value={selectedSlot}
                            onChange={(event) =>
                              setSelectedSlot(event.target.value)
                            }
                            disabled={availableSlots.length === 0}
                            className="input"
                            aria-label={t("myAppointments.newTime")}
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
                          <button
                            type="button"
                            onClick={() =>
                              void handleRescheduleAppointment(appointment._id)
                            }
                            disabled={!rescheduleDate || !selectedSlot}
                            className="btn btn-primary btn-sm"
                          >
                            ✅ {t("myAppointments.confirmNewTime")}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default MyAppointments;
