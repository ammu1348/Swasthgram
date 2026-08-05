import { useEffect, useState } from "react";
import axios from "axios";

function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  // Fetch Appointments
  const fetchAppointments = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/appointments/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAppointments(res.data.appointments);
    } catch (error) {
      console.error(error);
      alert("Failed to load appointments");
    } finally {
      setLoading(false);
    }
  };

  // Cancel Appointment
  const handleCancelAppointment = async (id) => {
    const confirmCancel = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmCancel) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.patch(
        `http://localhost:5000/api/appointments/cancel/${id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      fetchAppointments();

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
          "Failed to cancel appointment"
      );
    }
  };

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <h2 className="text-2xl font-bold text-green-700">
          Loading Appointments...
        </h2>
      </div>
    );
  }

  // No Appointments
  if (appointments.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <h2 className="text-3xl font-bold text-gray-600">
          📅 No Appointments Found
        </h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 p-8">

      <h1 className="text-4xl font-bold text-center text-green-700 mb-8">
        📋 My Appointments
      </h1>

      <div className="overflow-x-auto bg-white shadow-xl rounded-xl">

        <table className="w-full">

          <thead className="bg-green-700 text-white">
            <tr>
              <th className="p-4">Hospital</th>
              <th className="p-4">Doctor</th>
              <th className="p-4">Date</th>
              <th className="p-4">Time</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>

          <tbody>

            {appointments.map((appointment) => (

              <tr
                key={appointment._id}
                className="text-center border-b hover:bg-gray-50"
              >

                <td className="p-4">
                  {appointment.hospital}
                </td>

                <td className="p-4">
                  {appointment.doctor?.name}
                </td>

                <td className="p-4">
                  {new Date(
                    appointment.date
                  ).toLocaleDateString("en-IN")}
                </td>

                <td className="p-4">
                  {appointment.time}
                </td>

                <td className="p-4">

                  <span
                    className={`font-bold px-3 py-1 rounded-full ${
                      appointment.status === "Confirmed"
                        ? "bg-green-100 text-green-700"
                        : appointment.status === "Cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {appointment.status}
                  </span>

                </td>

                <td className="p-4">

                  {appointment.status === "Cancelled" ? (

                    <button
                      disabled
                      className="bg-gray-400 text-white px-4 py-2 rounded-lg cursor-not-allowed"
                    >
                      Cancelled
                    </button>

                  ) : (

                    <button
                      onClick={() =>
                        handleCancelAppointment(
                          appointment._id
                        )
                      }
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
                    >
                      Cancel
                    </button>

                  )}

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </div>
  );
}

export default MyAppointments;