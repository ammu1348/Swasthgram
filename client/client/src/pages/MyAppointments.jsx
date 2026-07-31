import { useEffect, useState } from "react";
import axios from "axios";

function MyAppointments() {
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    fetchAppointments();
  }, []);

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
    }
  };

  return (
    <div className="min-h-screen bg-green-50 p-8">
      <h1 className="text-3xl font-bold text-green-700 mb-6">
        📋 My Appointments
      </h1>

      <table className="w-full bg-white shadow-lg rounded-lg">
        <thead className="bg-green-700 text-white">
          <tr>
            <th className="p-3">Hospital</th>
            <th className="p-3">Doctor</th>
            <th className="p-3">Date</th>
            <th className="p-3">Time</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>

        <tbody>
          {appointments.map((appointment) => (
            <tr
              key={appointment._id}
              className="text-center border-b"
            >
              <td className="p-3">{appointment.hospital}</td>
              <td className="p-3">{appointment.doctor}</td>
              <td className="p-3">{appointment.date}</td>
              <td className="p-3">{appointment.time}</td>
              <td className="p-3">{appointment.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default MyAppointments;