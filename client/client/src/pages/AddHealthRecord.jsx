import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function AddHealthRecord() {
  const navigate = useNavigate();

  const [record, setRecord] = useState({
    bloodPressure: "",
    sugarLevel: "",
    weight: "",
    temperature: "",
    diagnosis: "",
    prescription: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setRecord({
      ...record,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/health/add",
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
        "Failed to add health record"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
        <div className="min-h-screen bg-green-50 flex justify-center items-center py-10">

      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-2xl">

        <h1 className="text-3xl font-bold text-center text-green-700 mb-8">
          🩺 Add Health Record
        </h1>

        <input
          type="text"
          name="bloodPressure"
          placeholder="Blood Pressure (e.g. 120/80)"
          value={record.bloodPressure}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="sugarLevel"
          placeholder="Sugar Level (mg/dL)"
          value={record.sugarLevel}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="number"
          name="weight"
          placeholder="Weight (kg)"
          value={record.weight}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="number"
          name="temperature"
          placeholder="Temperature (°C)"
          value={record.temperature}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="diagnosis"
          placeholder="Diagnosis"
          value={record.diagnosis}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="prescription"
          placeholder="Prescription"
          value={record.prescription}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <textarea
          name="notes"
          placeholder="Additional Notes"
          rows="4"
          value={record.notes}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-6"
        />

        <div className="flex gap-4">

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg disabled:bg-gray-400"
          >
            {loading ? "Saving..." : "💾 Save Record"}
          </button>

          <button
            onClick={() => navigate("/health-records")}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
          >
            Cancel
          </button>

        </div>

      </div>

    </div>
  );
}

export default AddHealthRecord;