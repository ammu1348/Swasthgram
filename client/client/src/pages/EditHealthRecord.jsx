import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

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

  useEffect(() => {
    fetchRecord();
  }, []);

  // ==========================
  // Fetch Single Record
  // ==========================
  const fetchRecord = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:5000/api/health/${id}`,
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
  };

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
        `http://localhost:5000/api/health/${id}`,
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
          ✏️ Edit Health Record
        </h1>

        <input
          type="text"
          name="bloodPressure"
          placeholder="Blood Pressure"
          value={record.bloodPressure}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="sugarLevel"
          placeholder="Sugar Level"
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
            onClick={handleUpdate}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg"
          >
            💾 Update Record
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

export default EditHealthRecord;