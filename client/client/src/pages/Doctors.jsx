import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Doctors() {
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [hospital, setHospital] = useState("");
  const [specialization, setSpecialization] = useState("");

  useEffect(() => {
    fetchDoctors();
  }, [search, city, hospital, specialization]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        "http://localhost:5000/api/doctors",
        {
          params: {
            search,
            city,
            hospital,
            specialization,
          },
        }
      );

      setDoctors(res.data.doctors);
    } catch (error) {
      console.error(error);
      alert("Failed to load doctors");
    } finally {
      setLoading(false);
    }
  };

  const handleBook = (doctor) => {
    navigate("/appointment", {
      state: {
        doctor,
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <h2 className="text-3xl font-bold text-green-700">
          Loading Doctors...
        </h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 p-8">

      <h1 className="text-4xl font-bold text-green-700 text-center mb-8">
        👨‍⚕️ Available Doctors
      </h1>

      {/* Search & Filter */}
      <div className="bg-white shadow-xl rounded-xl p-6 mb-8 grid md:grid-cols-2 lg:grid-cols-4 gap-4">

        <input
          type="text"
          placeholder="🔍 Search Doctor"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border p-3 rounded-lg"
        />

        <input
          type="text"
          placeholder="📍 City"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="border p-3 rounded-lg"
        />

        <input
          type="text"
          placeholder="🏥 Hospital"
          value={hospital}
          onChange={(e) => setHospital(e.target.value)}
          className="border p-3 rounded-lg"
        />

        <input
          type="text"
          placeholder="❤️ Specialization"
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
          className="border p-3 rounded-lg"
        />

      </div>

      {doctors.length === 0 ? (
        <div className="text-center mt-20">
          <h2 className="text-3xl font-bold text-gray-600">
            😔 No Doctors Found
          </h2>

          <p className="text-gray-500 mt-3">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">

          {doctors.map((doctor) => (

            <div
              key={doctor._id}
              onClick={() => navigate(`/doctor/${doctor._id}`)}
              className="bg-white rounded-xl shadow-xl p-6 cursor-pointer hover:shadow-2xl transition"
            >

              <h2 className="text-2xl font-bold text-green-700">
                👨‍⚕️ {doctor.name}
              </h2>

              <p className="mt-3">
                🏥 <b>Hospital:</b> {doctor.hospital}
              </p>

              <p>
                ❤️ <b>Specialization:</b> {doctor.specialization}
              </p>

              <p>
                ⭐ <b>Experience:</b> {doctor.experience} Years
              </p>

              <p>
                💰 <b>Consultation Fee:</b> ₹{doctor.fee}
              </p>

              <p>
                🕒 <b>Available Time:</b> {doctor.availableTime}
              </p>

              <p>
                📍 <b>Location:</b> {doctor.city}, {doctor.state}
              </p>

              <div className="mt-6">

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBook(doctor);
                  }}
                  className="w-full bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg"
                >
                  📅 Book Appointment
                </button>

              </div>

            </div>

          ))}

        </div>
      )}

    </div>
  );
}

export default Doctors;