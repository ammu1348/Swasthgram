import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

function EditDoctor() {
  const { id } = useParams();
  const navigate = useNavigate();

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

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDoctor();
  }, []);

  // ==========================
  // Fetch Doctor
  // ==========================
  const fetchDoctor = async () => {
    try {
      const res = await axios.get(
        `http://localhost:5000/api/doctors/${id}`
      );

      setDoctor(res.data.doctor);

    } catch (error) {
      console.error(error);
      alert("Failed to load doctor");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Input Change
  // ==========================
  const handleChange = (e) => {
    setDoctor({
      ...doctor,
      [e.target.name]: e.target.value,
    });
  };

  // ==========================
  // Available Days
  // ==========================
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
        availableDays: [
          ...doctor.availableDays,
          day,
        ],
      });
    }
  };

  // ==========================
  // Update Doctor
  // ==========================
  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `http://localhost:5000/api/doctors/${id}`,
        doctor,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate(`/doctor/${id}`);

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to update doctor"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center">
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
          ✏️ Edit Doctor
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
          placeholder="Experience"
          value={doctor.experience}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="number"
          name="fee"
          placeholder="Consultation Fee"
          value={doctor.fee}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <div className="mb-5">

          <label className="block font-semibold mb-3">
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
          placeholder="Available Time"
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

        <div className="flex gap-4">

          <button
            onClick={handleUpdate}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg"
          >
            💾 Save Changes
          </button>

          <button
            onClick={() => navigate(`/doctor/${id}`)}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
          >
            Cancel
          </button>

        </div>

      </div>

    </div>
  );
}

export default EditDoctor;