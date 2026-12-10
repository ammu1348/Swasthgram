import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

function DoctorAvailability() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [date, setDate] = useState(getTodayInKolkata);
  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [duration, setDuration] = useState(null);
  const [loadedDate, setLoadedDate] = useState("");
  const [error, setError] = useState("");

  const loading = loadedDate !== date;

  useEffect(() => {
    let active = true;
    axios
      .get(`${API_BASE_URL}/api/doctors/${id}/slots`, { params: { date } })
      .then((response) => {
        if (!active) {
          return;
        }
        setDoctor(response.data.doctor);
        setSlots(response.data.slots || []);
        setDuration(response.data.consultationDurationMinutes);
        setError("");
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Unable to load doctor availability."
          );
          setSlots([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoadedDate(date);
        }
      });

    return () => {
      active = false;
    };
  }, [date, id]);

  return (
    <main className="page">
      <div className="card mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn btn-ghost mb-4"
        >
          ← Back
        </button>
        <h1 className="page-title">Available Doctor Slots</h1>
        {doctor && (
          <p className="mt-2 text-base font-semibold text-gray-700">
            {doctor.name} · {doctor.specialization}
          </p>
        )}
        <p className="mt-1 text-base text-gray-600">
          Times shown in India Standard Time (Asia/Kolkata).
        </p>

        <div className="mt-6">
          <label htmlFor="availability-date" className="field-label">
            Select date
          </label>
          <input
            id="availability-date"
            type="date"
            min={getTodayInKolkata()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="input sm:max-w-xs"
          />
        </div>

        {loading ? (
          <div className="loading-state">Loading availability...</div>
        ) : error ? (
          <p role="alert" className="alert-error mt-8">
            {error}
          </p>
        ) : slots.length === 0 ? (
          <div className="empty-state mt-8">
            <p className="empty-state-text">
              No available slots for this date.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-6 text-base text-gray-600">
              Consultation duration: {duration} minutes
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {slots.map((slot) => (
                <li
                  key={slot}
                  className="flex min-h-[44px] items-center justify-center rounded-xl border border-green-200 bg-green-50 p-3 text-center text-base font-semibold text-green-900"
                >
                  {slot}
                </li>
              ))}
            </ul>
          </>
        )}

        {doctor && (
          <button
            type="button"
            onClick={() =>
              navigate("/appointment", { state: { doctor } })
            }
            className="btn btn-primary btn-block mt-8"
          >
            📅 {t("common.bookAppointment")}
          </button>
        )}
      </div>
    </main>
  );
}

export default DoctorAvailability;
