import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function DoctorSchedule() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState({
    consultationDurationMinutes: 30,
    workingDays: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchSchedule = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${API_BASE_URL}/api/doctors/${id}/schedule`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSchedule({
        consultationDurationMinutes:
          response.data.schedule.consultationDurationMinutes,
        workingDays: response.data.schedule.workingDays || [],
      });
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to load this doctor schedule."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(fetchSchedule);
  }, [fetchSchedule]);

  const updateWorkingDay = (dayOfWeek, updates) => {
    setSchedule((current) => ({
      ...current,
      workingDays: current.workingDays.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, ...updates } : day
      ),
    }));
    setMessage("");
  };

  const toggleWorkingDay = (dayOfWeek, enabled) => {
    setSchedule((current) => ({
      ...current,
      workingDays: enabled
        ? [
            ...current.workingDays,
            {
              dayOfWeek,
              startTime: "09:00",
              endTime: "17:00",
              breaks: [],
            },
          ].sort((left, right) => left.dayOfWeek - right.dayOfWeek)
        : current.workingDays.filter((day) => day.dayOfWeek !== dayOfWeek),
    }));
    setMessage("");
  };

  const updateBreak = (dayOfWeek, breakIndex, field, value) => {
    const day = schedule.workingDays.find(
      (item) => item.dayOfWeek === dayOfWeek
    );
    const breaks = (day?.breaks || []).map((breakTime, index) =>
      index === breakIndex ? { ...breakTime, [field]: value } : breakTime
    );
    updateWorkingDay(dayOfWeek, { breaks });
  };

  const addBreak = (dayOfWeek) => {
    const day = schedule.workingDays.find(
      (item) => item.dayOfWeek === dayOfWeek
    );
    updateWorkingDay(dayOfWeek, {
      breaks: [
        ...(day?.breaks || []),
        { startTime: "12:00", endTime: "13:00" },
      ],
    });
  };

  const removeBreak = (dayOfWeek, breakIndex) => {
    const day = schedule.workingDays.find(
      (item) => item.dayOfWeek === dayOfWeek
    );
    updateWorkingDay(dayOfWeek, {
      breaks: (day?.breaks || []).filter((_, index) => index !== breakIndex),
    });
  };

  const saveSchedule = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API_BASE_URL}/api/doctors/${id}/schedule`,
        schedule,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSchedule({
        consultationDurationMinutes:
          response.data.schedule.consultationDurationMinutes,
        workingDays: response.data.schedule.workingDays || [],
      });
      setMessage(response.data.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to save this doctor schedule."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">Loading schedule...</div>
      </div>
    );
  }

  return (
    <main className="page">
      <div className="card mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn btn-ghost mb-4"
        >
          ← Back
        </button>
        <h1 className="page-title">Doctor Availability</h1>
        <p className="page-subtitle">
          Set a repeating weekly schedule. Times use India Standard Time
          (Asia/Kolkata).
        </p>

        {error && (
          <p role="alert" className="alert-error mt-6">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="alert-success mt-6">
            {message}
          </p>
        )}

        <form onSubmit={saveSchedule} className="mt-6">
          <label
            htmlFor="consultation-duration"
            className="field-label"
          >
            Consultation duration (minutes)
          </label>
          <input
            id="consultation-duration"
            type="number"
            min="5"
            max="240"
            step="1"
            required
            value={schedule.consultationDurationMinutes}
            onChange={(event) => {
              setSchedule((current) => ({
                ...current,
                consultationDurationMinutes: Number(event.target.value),
              }));
              setMessage("");
            }}
            className="input sm:max-w-xs"
          />

          <div className="mt-6 space-y-4">
            {DAYS_OF_WEEK.map((dayName, dayOfWeek) => {
              const workingDay = schedule.workingDays.find(
                (day) => day.dayOfWeek === dayOfWeek
              );

              return (
                <fieldset
                  key={dayName}
                  className="rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5"
                >
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base font-semibold text-gray-900">
                    <input
                      type="checkbox"
                      checked={Boolean(workingDay)}
                      onChange={(event) =>
                        toggleWorkingDay(dayOfWeek, event.target.checked)
                      }
                      className="h-5 w-5 shrink-0 accent-green-700"
                    />
                    {dayName}
                  </label>

                  {workingDay && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`start-${dayOfWeek}`}
                          className="field-label"
                        >
                          Start time
                        </label>
                        <input
                          id={`start-${dayOfWeek}`}
                          type="time"
                          required
                          value={workingDay.startTime}
                          onChange={(event) =>
                            updateWorkingDay(dayOfWeek, {
                              startTime: event.target.value,
                            })
                          }
                          className="input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`end-${dayOfWeek}`}
                          className="field-label"
                        >
                          End time
                        </label>
                        <input
                          id={`end-${dayOfWeek}`}
                          type="time"
                          required
                          value={workingDay.endTime}
                          onChange={(event) =>
                            updateWorkingDay(dayOfWeek, {
                              endTime: event.target.value,
                            })
                          }
                          className="input"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-base font-semibold text-gray-900">
                            Breaks
                          </span>
                          <button
                            type="button"
                            onClick={() => addBreak(dayOfWeek)}
                            className="btn btn-ghost btn-sm"
                          >
                            + Add break
                          </button>
                        </div>
                        {workingDay.breaks?.map((breakTime, breakIndex) => (
                          <div
                            key={`${dayOfWeek}-${breakIndex}`}
                            className="mb-2 flex flex-wrap items-end gap-3"
                          >
                            <div>
                              <label
                                htmlFor={`break-start-${dayOfWeek}-${breakIndex}`}
                                className="field-label"
                              >
                                From
                              </label>
                              <input
                                id={`break-start-${dayOfWeek}-${breakIndex}`}
                                type="time"
                                required
                                value={breakTime.startTime}
                                onChange={(event) =>
                                  updateBreak(
                                    dayOfWeek,
                                    breakIndex,
                                    "startTime",
                                    event.target.value
                                  )
                                }
                                className="input"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`break-end-${dayOfWeek}-${breakIndex}`}
                                className="field-label"
                              >
                                To
                              </label>
                              <input
                                id={`break-end-${dayOfWeek}-${breakIndex}`}
                                type="time"
                                required
                                value={breakTime.endTime}
                                onChange={(event) =>
                                  updateBreak(
                                    dayOfWeek,
                                    breakIndex,
                                    "endTime",
                                    event.target.value
                                  )
                                }
                                className="input"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                removeBreak(dayOfWeek, breakIndex)
                              }
                              className="btn btn-danger-outline btn-sm"
                            >
                              ✕ Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary btn-block mt-6 sm:w-auto"
          >
            💾 {saving ? "Saving..." : "Save Schedule"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default DoctorSchedule;
