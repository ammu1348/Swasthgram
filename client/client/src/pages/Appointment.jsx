import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

function Appointment() {
  const navigate = useNavigate();
  const location = useLocation();

  const selectedDoctor = location.state?.doctor;

  const [formData, setFormData] = useState({
    date: "",
    time: "",
  });

  if (!selectedDoctor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow-lg text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">
            No Doctor Selected
          </h2>

          <button
            onClick={() => navigate("/doctors")}
            className="bg-green-700 text-white px-5 py-3 rounded-lg"
          >
            View Doctors
          </button>
        </div>
      </div>
    );
  }

  const handleBookAppointment = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/appointments/book",
        {
          doctor: selectedDoctor._id,
          date: formData.date,
          time: formData.time,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/my-appointments");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
          "Booking Failed"
      );
    }
  };

  return (
    <div className="min-h-screen bg-green-50 flex justify-center items-center">

      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-xl">

        <h1 className="text-3xl font-bold text-green-700 text-center mb-6">
          📅 Book Appointment
        </h1>

        <div className="bg-gray-100 rounded-lg p-5 mb-6">

          <p><b>👨‍⚕️ Doctor:</b> {selectedDoctor.name}</p>

          <p><b>🏥 Hospital:</b> {selectedDoctor.hospital}</p>

          <p><b>❤️ Specialization:</b> {selectedDoctor.specialization}</p>

          <p><b>⭐ Experience:</b> {selectedDoctor.experience} Years</p>

          <p><b>💰 Fee:</b> ₹{selectedDoctor.fee}</p>

          <p><b>🕒 Time:</b> {selectedDoctor.availableTime}</p>

        </div>

        <input
          type="date"
          value={formData.date}
          onChange={(e) =>
            setFormData({
              ...formData,
              date: e.target.value,
            })
          }
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="time"
          value={formData.time}
          onChange={(e) =>
            setFormData({
              ...formData,
              time: e.target.value,
            })
          }
          className="w-full border p-3 rounded-lg mb-6"
        />

        <button
          onClick={handleBookAppointment}
          className="w-full bg-green-700 text-white py-3 rounded-lg hover:bg-green-800"
        >
          Confirm Appointment
        </button>

      </div>

    </div>
  );
}

export default Appointment;