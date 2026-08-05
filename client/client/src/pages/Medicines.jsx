import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Medicines() {
  const navigate = useNavigate();

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMedicines();
  }, []);

  // ==========================
  // Fetch Medicines
  // ==========================
  const fetchMedicines = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/medicines/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMedicines(res.data.medicines);

    } catch (error) {
      console.error(error);
      alert("Failed to load medicines");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Delete Medicine
  // ==========================
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this medicine?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        `http://localhost:5000/api/medicines/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      fetchMedicines();

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to delete medicine"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-green-50">
        <h2 className="text-3xl font-bold text-green-700">
          Loading Medicines...
        </h2>
      </div>
    );
  }

  return (
        <div className="min-h-screen bg-green-50 p-8">

      <div className="flex justify-between items-center mb-8">

        <h1 className="text-4xl font-bold text-green-700">
          💊 My Medicines
        </h1>

        <button
          onClick={() => navigate("/add-medicine")}
          className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg"
        >
          ➕ Add Medicine
        </button>

      </div>

      {medicines.length === 0 ? (

        <div className="bg-white rounded-xl shadow-lg p-10 text-center">

          <h2 className="text-3xl font-bold text-gray-600">
            No Medicines Found
          </h2>

          <p className="text-gray-500 mt-3">
            Add your first medicine.
          </p>

        </div>

      ) : (

        <div className="overflow-x-auto bg-white rounded-xl shadow-xl">

          <table className="w-full">

            <thead className="bg-green-700 text-white">

              <tr>
                <th className="p-4">Medicine</th>
                <th className="p-4">Dosage</th>
                <th className="p-4">Timing</th>
                <th className="p-4">Start Date</th>
                <th className="p-4">End Date</th>
                <th className="p-4">Notes</th>
                <th className="p-4">Action</th>
              </tr>

            </thead>

            <tbody>

              {medicines.map((medicine) => (

                <tr
                  key={medicine._id}
                  className="border-b text-center hover:bg-gray-50"
                >

                  <td className="p-4">
                    {medicine.medicineName}
                  </td>

                  <td className="p-4">
                    {medicine.dosage}
                  </td>

                  <td className="p-4">
                    {medicine.timing}
                  </td>

                  <td className="p-4">
                    {new Date(medicine.startDate).toLocaleDateString("en-IN")}
                  </td>

                  <td className="p-4">
                    {new Date(medicine.endDate).toLocaleDateString("en-IN")}
                  </td>

                  <td className="p-4">
                    {medicine.notes || "-"}
                  </td>

                  <td className="p-4">

                    <div className="flex justify-center gap-2">

                      <button
                        onClick={() =>
                          navigate(`/edit-medicine/${medicine._id}`)
                        }
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg"
                      >
                        ✏️
                      </button>

                      <button
                        onClick={() =>
                          handleDelete(medicine._id)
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

export default Medicines;