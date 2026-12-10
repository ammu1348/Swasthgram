import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

function CreatePrescription() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get("appointmentId") || "";
  const [prescription, setPrescription] = useState({
    patientId: searchParams.get("patientId") || "",
    medicineName: "",
    dosage: "",
    frequency: "",
    duration: "",
    instructions: "",
    startDate: "",
    endDate: "",
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    setPrescription((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_BASE_URL}/api/medicines/prescriptions`,
        {
          ...prescription,
          appointmentId: appointmentId || undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(response.data.message);
      navigate("/medicines");
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message || "Failed to issue prescription"
      );
    } finally {
      setSaving(false);
    }
  };

  const isDoctor = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"))?.role === "doctor";
    } catch {
      return false;
    }
  })();
  if (!isDoctor) {
    return (
      <div className="page-narrow">
        <div className="alert-error text-center text-base">
          Only doctors can issue prescriptions.
        </div>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="btn btn-ghost btn-block mt-4"
        >
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <form
        onSubmit={handleSubmit}
        className="card"
      >
        <h1 className="page-title text-center">
          Issue Prescription
        </h1>
        <div className="alert-info mt-6">
          Prescriptions require a confirmed appointment or valid ABDM consent.
          Medicine reminders are not automatically delivered.
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="field-label" htmlFor="patientId">
              Patient ID
            </label>
            <input
              id="patientId"
              name="patientId"
              value={prescription.patientId}
              onChange={handleChange}
              readOnly={Boolean(appointmentId)}
              required
              className="input read-only:bg-gray-100"
            />
            {appointmentId && (
              <p className="hint-text">
                Patient selected from the confirmed appointment.
              </p>
            )}
          </div>

          <div>
            <label className="field-label" htmlFor="medicineName">
              Medicine name
            </label>
            <input
              id="medicineName"
              name="medicineName"
              value={prescription.medicineName}
              onChange={handleChange}
              maxLength={150}
              required
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="dosage">
              Dosage
            </label>
            <input
              id="dosage"
              name="dosage"
              value={prescription.dosage}
              onChange={handleChange}
              placeholder="e.g. 1 tablet"
              maxLength={120}
              required
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="frequency">
              Frequency
            </label>
            <input
              id="frequency"
              name="frequency"
              value={prescription.frequency}
              onChange={handleChange}
              placeholder="e.g. Twice daily"
              maxLength={120}
              required
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="duration">
              Duration
            </label>
            <input
              id="duration"
              name="duration"
              value={prescription.duration}
              onChange={handleChange}
              placeholder="e.g. 7 days"
              maxLength={120}
              required
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="startDate">
              Start date
            </label>
            <input
              id="startDate"
              type="date"
              name="startDate"
              value={prescription.startDate}
              onChange={handleChange}
              required
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="endDate">
              End date
            </label>
            <input
              id="endDate"
              type="date"
              name="endDate"
              value={prescription.endDate}
              min={prescription.startDate || undefined}
              onChange={handleChange}
              required
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="instructions">
              Instructions
            </label>
            <textarea
              id="instructions"
              name="instructions"
              rows="4"
              maxLength={2000}
              value={prescription.instructions}
              onChange={handleChange}
              className="input"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary flex-1"
          >
            {saving ? "Saving..." : "Issue prescription"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/my-appointments")}
            className="btn btn-secondary flex-1"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreatePrescription;
