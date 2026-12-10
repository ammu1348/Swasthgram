import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";

function EditHealthRecord() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);

  const [record, setRecord] = useState({
    bloodPressure: "",
    sugarLevel: "",
    weight: "",
    temperature: "",
    diagnosis: "",
    prescription: "",
    notes: "",
  });

  // ==========================
  // Fetch Single Record
  // ==========================
  const fetchRecord = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `${API_BASE_URL}/api/health/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setRecord({
        bloodPressure: res.data.record.bloodPressure,
        sugarLevel: res.data.record.sugarLevel,
        weight: res.data.record.weight,
        temperature: res.data.record.temperature,
        diagnosis: res.data.record.diagnosis,
        prescription: res.data.record.prescription,
        notes: res.data.record.notes,
      });

    } catch (error) {
      console.error(error);
      alert("Failed to load record");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(fetchRecord);
  }, [fetchRecord]);

  const handleChange = (e) => {
    setRecord({
      ...record,
      [e.target.name]: e.target.value,
    });
  };

  // ==========================
  // Update Record
  // ==========================
  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `${API_BASE_URL}/api/health/${id}`,
        record,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/health-records");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to update record"
      );
    }
  };

  if (loading) {
    return (
      <div className="page-narrow">
        <div className="loading-state">Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center">
          ✏️ Edit Health Record
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleUpdate();
          }}
        >
          <div>
            <label className="field-label" htmlFor="bloodPressure">Blood Pressure</label>
            <input
              id="bloodPressure"
              type="text"
              name="bloodPressure"
              placeholder="Blood Pressure"
              value={record.bloodPressure}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="sugarLevel">Sugar Level</label>
            <input
              id="sugarLevel"
              type="text"
              name="sugarLevel"
              placeholder="Sugar Level"
              value={record.sugarLevel}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="weight">Weight</label>
            <input
              id="weight"
              type="number"
              name="weight"
              placeholder="Weight (kg)"
              value={record.weight}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="temperature">Temperature</label>
            <input
              id="temperature"
              type="number"
              name="temperature"
              placeholder="Temperature (°C)"
              value={record.temperature}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="diagnosis">Diagnosis</label>
            <input
              id="diagnosis"
              type="text"
              name="diagnosis"
              placeholder="Diagnosis"
              value={record.diagnosis}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="prescription">Prescription</label>
            <input
              id="prescription"
              type="text"
              name="prescription"
              placeholder="Prescription"
              value={record.prescription}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="notes">Additional Notes</label>
            <textarea
              id="notes"
              name="notes"
              placeholder="Additional Notes"
              rows="4"
              value={record.notes}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              className="btn btn-primary flex-1"
            >
              💾 Update Record
            </button>

            <button
              type="button"
              onClick={() => navigate("/health-records")}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditHealthRecord;
