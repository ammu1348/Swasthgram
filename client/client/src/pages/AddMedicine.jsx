import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";

function AddMedicine() {
  const navigate = useNavigate();

  const [medicine, setMedicine] = useState({
    medicineName: "",
    dosage: "",
    timing: "",
    startDate: "",
    endDate: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setMedicine({
      ...medicine,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await axios.post(
        API_BASE_URL + "/api/medicines/add",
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
        "Failed to add medicine"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center">
          💊 Add Medicine
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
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
              disabled={loading}
              className="btn btn-primary flex-1"
            >
              {loading ? "Saving..." : "💾 Save Medicine"}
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

export default AddMedicine;
