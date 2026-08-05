import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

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
        "http://localhost:5000/api/medicines/add",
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
        <div className="min-h-screen bg-green-50 flex justify-center items-center py-10">

      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-2xl">

        <h1 className="text-3xl font-bold text-center text-green-700 mb-8">
          💊 Add Medicine
        </h1>

        <input
          type="text"
          name="medicineName"
          placeholder="Medicine Name"
          value={medicine.medicineName}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="dosage"
          placeholder="Dosage (e.g. 1 Tablet)"
          value={medicine.dosage}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <select
          name="timing"
          value={medicine.timing}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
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

        <label className="block font-semibold mb-2">
          Start Date
        </label>

        <input
          type="date"
          name="startDate"
          value={medicine.startDate}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <label className="block font-semibold mb-2">
          End Date
        </label>

        <input
          type="date"
          name="endDate"
          value={medicine.endDate}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <textarea
          name="notes"
          placeholder="Additional Notes"
          rows="4"
          value={medicine.notes}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-6"
        />

        <div className="flex gap-4">

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg disabled:bg-gray-400"
          >
            {loading ? "Saving..." : "💾 Save Medicine"}
          </button>

          <button
            onClick={() => navigate("/medicines")}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
          >
            Cancel
          </button>

        </div>

      </div>

    </div>
  );
}

export default AddMedicine;