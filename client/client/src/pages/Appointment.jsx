import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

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

function Appointment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const selectedDoctor = location.state?.doctor;

  const [formData, setFormData] = useState(() => ({
    date: getTodayInKolkata(),
    slot: "",
  }));
  const [slots, setSlots] = useState([]);
  const [duration, setDuration] = useState(null);
  const [loadedDate, setLoadedDate] = useState("");
  const [slotError, setSlotError] = useState("");
  const [booking, setBooking] = useState(false);

  const loadingSlots = loadedDate !== formData.date;

  useEffect(() => {
    if (!selectedDoctor?._id) {
      return undefined;
    }

    let active = true;
    axios
      .get(`${API_BASE_URL}/api/doctors/${selectedDoctor._id}/slots`, {
        params: { date: formData.date },
      })
      .then((response) => {
        if (!active) {
          return;
        }
        setSlots(response.data.slots || []);
        setDuration(response.data.consultationDurationMinutes);
        setSlotError("");
      })
      .catch((error) => {
        if (active) {
          setSlots([]);
          setSlotError(
            error.response?.data?.message ||
              t("appointment.slotsLoadFailed")
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoadedDate(formData.date);
        }
      });

    return () => {
      active = false;
    };
  }, [formData.date, selectedDoctor?._id]);

  if (!selectedDoctor) {
    return (
      <div className="page-narrow">
        <div className="empty-state">
          <h2 className="empty-state-title">
            {t("appointment.noDoctor")}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/doctors")}
            className="btn btn-primary mt-6"
          >
            {t("appointment.viewDoctors")}
          </button>
        </div>
      </div>
    );
  }

  const handleBookAppointment = async () => {
    if (!slots.includes(formData.slot) || loadingSlots || booking) {
      return;
    }

    setBooking(true);
    setSlotError("");
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_BASE_URL}/api/appointments/book`,
        {
          doctorId: selectedDoctor._id,
          date: formData.date,
          slot: formData.slot,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(response.data.message);
      navigate("/my-appointments");
    } catch (error) {
      setSlotError(
        error.response?.data?.message || t("appointment.bookingFailed")
      );
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="page-narrow">
      <button
        type="button"
        onClick={() => navigate("/doctors")}
        className="btn btn-ghost mb-4"
      >
        ← {t("appointment.viewDoctors")}
      </button>

      <div className="card">
        <h1 className="page-title text-center">
          {t("appointment.title")}
        </h1>

        <div className="mt-6 space-y-2 rounded-2xl bg-gray-50 p-5 text-base text-gray-700">
          <p><b>👨‍⚕️ {t("myAppointments.doctor")}:</b> {selectedDoctor.name}</p>
          <p><b>🏥 {t("doctors.hospitalLabel")}</b> {selectedDoctor.hospital}</p>
          <p><b>❤️ {t("doctors.specializationLabel")}</b> {selectedDoctor.specialization}</p>
          <p><b>⭐ {t("doctors.experienceLabel")}</b> {t("doctors.years", { years: selectedDoctor.experience })}</p>
          <p><b>💰 {t("doctors.feeLabel")}</b> ₹{selectedDoctor.fee}</p>
          <p className="pt-1 text-base text-gray-600">
            {t("appointment.scheduleNote")}
          </p>
        </div>

        <div className="mt-6">
          <label htmlFor="appointment-date" className="field-label">
            {t("appointment.dateLabel")}
          </label>
          <input
            id="appointment-date"
            type="date"
            min={getTodayInKolkata()}
            value={formData.date}
            onChange={(event) =>
              setFormData({ date: event.target.value, slot: "" })
            }
            className="input"
          />
        </div>

        <h2 className="mb-3 mt-6 text-base font-semibold text-gray-900">
          {t("appointment.slotsLabel")}
          {duration && (
            <span className="ml-2 font-normal text-gray-600">
              {t("appointment.durationMinutes", { duration })}
            </span>
          )}
        </h2>

        {loadingSlots ? (
          <p className="mb-6 text-base text-gray-600">
            {t("appointment.loadingSlots")}
          </p>
        ) : slotError ? (
          <p role="alert" className="alert-error mb-6">
            {slotError}
          </p>
        ) : slots.length === 0 ? (
          <p className="mb-6 rounded-xl bg-gray-50 p-4 text-base text-gray-700">
            {t("appointment.noSlots")}
          </p>
        ) : (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {slots.map((slot) => (
              <button
                type="button"
                key={slot}
                aria-pressed={formData.slot === slot}
                onClick={() =>
                  setFormData((current) => ({ ...current, slot }))
                }
                className={`min-h-[44px] rounded-xl border p-3 text-base font-semibold ${
                  formData.slot === slot
                    ? "border-green-800 bg-green-800 text-white"
                    : "border-green-300 bg-green-50 text-green-900 hover:bg-green-100"
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          disabled={
            booking ||
            loadingSlots ||
            !formData.slot ||
            !slots.includes(formData.slot)
          }
          onClick={handleBookAppointment}
          className="btn btn-primary btn-block"
        >
          ✅ {booking ? t("appointment.booking") : t("appointment.confirm")}
        </button>
      </div>
    </div>
  );
}

export default Appointment;
