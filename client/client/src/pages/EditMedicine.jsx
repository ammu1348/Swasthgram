import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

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

  useEffect(() => {
    fetchMedicine();
  }, []);

  // ==========================
  // Fetch Single Medicine
  // ==========================
  const fetchMedicine = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:5000/api/medicines/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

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
  };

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
        `http://localhost:5000/api/medicines/${id}`,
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
      <div className="min-h-screen flex justify-center items-center bg-green-50">
        <h2 className="text-3xl font-bold text-green-700">
          Loading...
        </h2>
      </div>
    );
  }

  return (
        <div className="min-h-screen bg-green-50 flex justify-center items-center py-10">

      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-2xl">

        <h1 className="text-3xl font-bold text-center text-green-700 mb-8">
          ✏️ Edit Medicine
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
            onClick={handleUpdate}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg"
          >
            💾 Update Medicine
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

export default EditMedicine;