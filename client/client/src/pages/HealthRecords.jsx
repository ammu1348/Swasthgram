import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function HealthRecords() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecords();
  }, []);

  // ==========================
  // Fetch Records
  // ==========================
  const fetchRecords = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/health/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setRecords(res.data.records);

    } catch (error) {
      console.error(error);
      alert("Failed to load health records");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Delete Record
  // ==========================
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Delete this health record?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        `http://localhost:5000/api/health/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      fetchRecords();

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Delete failed"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-green-50">
        <h2 className="text-3xl font-bold text-green-700">
          Loading Health Records...
        </h2>
      </div>
    );
  }

  return (
        <div className="min-h-screen bg-green-50 p-8">

      <div className="flex justify-between items-center mb-8">

        <h1 className="text-4xl font-bold text-green-700">
          🩺 My Health Records
        </h1>

        <button
          onClick={() => navigate("/add-health-record")}
          className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg"
        >
          ➕ Add Record
        </button>

      </div>

      {records.length === 0 ? (

        <div className="bg-white rounded-xl shadow-lg p-10 text-center">

          <h2 className="text-3xl font-bold text-gray-600">
            No Health Records Found
          </h2>

          <p className="text-gray-500 mt-3">
            Add your first health record.
          </p>

        </div>

      ) : (

        <div className="overflow-x-auto bg-white rounded-xl shadow-xl">

          <table className="w-full">

            <thead className="bg-green-700 text-white">

              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">BP</th>
                <th className="p-4">Sugar</th>
                <th className="p-4">Weight</th>
                <th className="p-4">Temperature</th>
                <th className="p-4">Diagnosis</th>
                <th className="p-4">Prescription</th>
                <th className="p-4">Action</th>
              </tr>

            </thead>

            <tbody>

              {records.map((record) => (

                <tr
                  key={record._id}
                  className="border-b text-center hover:bg-gray-50"
                >

                  <td className="p-4">
                    {new Date(record.recordDate).toLocaleDateString("en-IN")}
                  </td>

                  <td className="p-4">
                    {record.bloodPressure}
                  </td>

                  <td className="p-4">
                    {record.sugarLevel}
                  </td>

                  <td className="p-4">
                    {record.weight} kg
                  </td>

                  <td className="p-4">
                    {record.temperature} °C
                  </td>

                  <td className="p-4">
                    {record.diagnosis}
                  </td>

                  <td className="p-4">
                    {record.prescription}
                  </td>

                  <td className="p-4">

                    <div className="flex justify-center gap-2">

                      <button
                        onClick={() =>
                          navigate(`/edit-health-record/${record._id}`)
                        }
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg"
                      >
                        ✏️
                      </button>

                      <button
                        onClick={() =>
                          handleDelete(record._id)
                        }
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg"
                      >
                        🗑️
                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </div>
  );
}

export default HealthRecords;