import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

function DoctorProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  const user = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    fetchDoctor();
  }, []);

  // ==========================
  // Fetch Doctor Details
  // ==========================
  const fetchDoctor = async () => {
    try {
      const res = await axios.get(
        `http://localhost:5000/api/doctors/${id}`
      );

      setDoctor(res.data.doctor);
    } catch (error) {
      console.error(error);
      alert("Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Delete Doctor
  // ==========================
  const handleDeleteDoctor = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this doctor?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        `http://localhost:5000/api/doctors/${doctor._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/doctors");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to delete doctor"
      );
    }
  };

  // ==========================
  // Loading Screen
  // ==========================
  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-green-50">
        <h2 className="text-3xl font-bold text-green-700">
          Loading Doctor...
        </h2>
      </div>
    );
  }

  // ==========================
  // Doctor Not Found
  // ==========================
  if (!doctor) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-green-50">
        <h2 className="text-3xl font-bold text-red-600">
          Doctor Not Found
        </h2>
      </div>
    );
  }

  return (
      <div className="min-h-screen bg-green-50 py-10">

      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-xl p-8">

        <div className="flex flex-col md:flex-row gap-8">

          {/* Doctor Image */}
          <div className="flex justify-center">

            <img
              src="https://cdn-icons-png.flaticon.com/512/387/387561.png"
              alt="Doctor"
              className="w-56 h-56 rounded-full border-4 border-green-600"
            />

          </div>

          {/* Doctor Details */}
          <div className="flex-1">

            <h1 className="text-4xl font-bold text-green-700">
              👨‍⚕️ {doctor.name}
            </h1>

            <p className="mt-3 text-lg">
              🏥 <b>Hospital:</b> {doctor.hospital}
            </p>

            <p className="mt-2">
              ❤️ <b>Specialization:</b> {doctor.specialization}
            </p>

            <p className="mt-2">
              ⭐ <b>Experience:</b> {doctor.experience} Years
            </p>

            <p className="mt-2">
              💰 <b>Consultation Fee:</b> ₹{doctor.fee}
            </p>

            <p className="mt-2">
              📍 <b>Location:</b> {doctor.city}, {doctor.state}
            </p>

            <p className="mt-2">
              📅 <b>Available Days:</b>{" "}
              {doctor.availableDays?.join(", ")}
            </p>

            <p className="mt-2">
              🕒 <b>Available Time:</b> {doctor.availableTime}
            </p>

            <p className="mt-2">
              ✅ <b>Status:</b> {doctor.status}
            </p>

            {/* Admin Buttons */}
            {user?.role === "admin" && (
              <div className="flex gap-4 mt-8">

                <button
                  onClick={() => navigate(`/edit-doctor/${doctor._id}`)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
                >
                  ✏️ Edit Doctor
                </button>

                <button
                  onClick={handleDeleteDoctor}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg"
                >
                  🗑️ Delete Doctor
                </button>

              </div>
            )}

            {/* Book Appointment */}
            <button
              onClick={() =>
                navigate("/appointment", {
                  state: {
                    doctor,
                  },
                })
              }
              className="mt-6 bg-green-700 hover:bg-green-800 text-white px-8 py-3 rounded-lg"
            >
              📅 Book Appointment
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}

export default DoctorProfile;