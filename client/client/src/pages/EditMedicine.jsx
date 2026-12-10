import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";

function EditMedicine() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);

  const [medicine, setMedicine] = useState({
    medicineName: "",
    dosage: "",
    timing: "",
    startDate: "",
    endDate: "",
    notes: "",
  });

  // ==========================
  // Fetch Single Medicine
  // ==========================
  const fetchMedicine = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `${API_BASE_URL}/api/medicines/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.medicine.prescribedBy) {
        alert("Doctor-issued prescription details cannot be edited.");
        navigate("/medicines");
        return;
      }

      setMedicine({
        medicineName: res.data.medicine.medicineName,
        dosage: res.data.medicine.dosage,
        timing: res.data.medicine.timing,
        startDate: res.data.medicine.startDate.slice(0, 10),
        endDate: res.data.medicine.endDate.slice(0, 10),
        notes: res.data.medicine.notes,
      });

    } catch (error) {
      console.error(error);
      alert("Failed to load medicine");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    void Promise.resolve().then(fetchMedicine);
  }, [fetchMedicine]);

  const handleChange = (e) => {
    setMedicine({
      ...medicine,
      [e.target.name]: e.target.value,
    });
  };

  // ==========================
  // Update Medicine
  // ==========================
  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `${API_BASE_URL}/api/medicines/${id}`,
        medicine,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/medicines");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to update medicine"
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
          ✏️ Edit Medicine
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleUpdate();
          }}
        >
          <div>
            <label className="field-label" htmlFor="medicineName">Medicine Name</label>
            <input
              id="medicineName"
              type="text"
              name="medicineName"
              placeholder="Medicine Name"
              value={medicine.medicineName}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="dosage">Dosage</label>
            <input
              id="dosage"
              type="text"
              name="dosage"
              placeholder="Dosage (e.g. 1 Tablet)"
              value={medicine.dosage}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="timing">Timing</label>
            <select
              id="timing"
              name="timing"
              value={medicine.timing}
              onChange={handleChange}
              className="input"
            >
              <option value="">Select Timing</option>
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="Night">Night</option>
              <option value="Morning & Night">Morning & Night</option>
              <option value="Morning, Afternoon & Night">
                Morning, Afternoon & Night
              </option>
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="startDate">Start Date</label>
            <input
              id="startDate"
              type="date"
              name="startDate"
              value={medicine.startDate}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="endDate">End Date</label>
            <input
              id="endDate"
              type="date"
              name="endDate"
              value={medicine.endDate}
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
              value={medicine.notes}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              className="btn btn-primary flex-1"
            >
              💾 Update Medicine
            </button>

            <button
              type="button"
              onClick={() => navigate("/medicines")}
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

export default EditMedicine;
