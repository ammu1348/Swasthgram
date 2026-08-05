import { useState } from "react";
import axios from "axios";

function AddDoctor() {
  const [doctor, setDoctor] = useState({
    name: "",
    hospital: "",
    specialization: "",
    experience: "",
    fee: "",
    availableDays: [],
    availableTime: "",
    city: "",
    state: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setDoctor({
      ...doctor,
      [e.target.name]: e.target.value,
    });
  };

  const handleDayChange = (day) => {
    if (doctor.availableDays.includes(day)) {
      setDoctor({
        ...doctor,
        availableDays: doctor.availableDays.filter(
          (d) => d !== day
        ),
      });
    } else {
      setDoctor({
        ...doctor,
        availableDays: [...doctor.availableDays, day],
      });
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/doctors/add",
        doctor,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      setDoctor({
        name: "",
        hospital: "",
        specialization: "",
        experience: "",
        fee: "",
        availableDays: [],
        availableTime: "",
        city: "",
        state: "",
      });

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to add doctor"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50 flex justify-center items-center py-10">
      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-2xl">

        <h1 className="text-3xl font-bold text-center text-green-700 mb-8">
          👨‍⚕️ Add Doctor
        </h1>

        <input
          type="text"
          name="name"
          placeholder="Doctor Name"
          value={doctor.name}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="hospital"
          placeholder="Hospital Name"
          value={doctor.hospital}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="specialization"
          placeholder="Specialization"
          value={doctor.specialization}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="number"
          name="experience"
          placeholder="Experience (Years)"
          value={doctor.experience}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="number"
          name="fee"
          placeholder="Consultation Fee (₹)"
          value={doctor.fee}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <div className="mb-5">
          <label className="block font-semibold text-gray-700 mb-3">
            Available Days
          </label>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

            {[
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ].map((day) => (
              <label
                key={day}
                className="flex items-center gap-2"
              >
                <input
                  type="checkbox"
                  checked={doctor.availableDays.includes(day)}
                  onChange={() => handleDayChange(day)}
                />

                {day}
              </label>
            ))}

          </div>
        </div>

        <input
          type="text"
          name="availableTime"
          placeholder="Available Time (09:00 AM - 05:00 PM)"
          value={doctor.availableTime}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="city"
          placeholder="City"
          value={doctor.city}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="state"
          placeholder="State"
          value={doctor.state}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-6"
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-green-700 text-white py-3 rounded-lg hover:bg-green-800 disabled:bg-gray-400"
        >
          {loading ? "Adding Doctor..." : "Add Doctor"}
        </button>

      </div>
    </div>
  );
}

export default AddDoctor;