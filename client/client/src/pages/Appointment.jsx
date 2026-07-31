import { useState } from "react";
import axios from "axios";

function Appointment() {
  const [formData, setFormData] = useState({
    hospital: "",
    doctor: "",
    date: "",
    time: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleBookAppointment = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/appointments/book",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      // Clear Form
      setFormData({
        hospital: "",
        doctor: "",
        date: "",
        time: "",
      });

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message || "Booking Failed"
      );
    }
  };

  return (
    <div className="min-h-screen bg-green-50 flex items-center justify-center">
      <div className="bg-white shadow-lg rounded-xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-green-700 text-center mb-6">
          📅 Book Appointment
        </h1>

        <input
          type="text"
          name="hospital"
          placeholder="Hospital Name"
          className="w-full border p-3 rounded-lg mb-4"
          value={formData.hospital}
          onChange={handleChange}
        />

        <input
          type="text"
          name="doctor"
          placeholder="Doctor Name"
          className="w-full border p-3 rounded-lg mb-4"
          value={formData.doctor}
          onChange={handleChange}
        />

        <input
          type="date"
          name="date"
          className="w-full border p-3 rounded-lg mb-4"
          value={formData.date}
          onChange={handleChange}
        />

        <input
          type="time"
          name="time"
          className="w-full border p-3 rounded-lg mb-6"
          value={formData.time}
          onChange={handleChange}
        />

        <button
          onClick={handleBookAppointment}
          className="w-full bg-green-700 text-white py-3 rounded-lg hover:bg-green-800"
        >
          Book Appointment
        </button>
      </div>
    </div>
  );
}

export default Appointment;