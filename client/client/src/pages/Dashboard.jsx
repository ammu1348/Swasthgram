import { useNavigate } from "react-router-dom";

function Dashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-green-50">

      {/* Header */}
      <div className="bg-green-700 text-white flex justify-between items-center px-8 py-4 shadow-lg">
        <h1 className="text-3xl font-bold">
          🌿 SwasthGram Dashboard
        </h1>

        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 px-5 py-2 rounded-lg"
        >
          Logout
        </button>
      </div>

      {/* Welcome */}
      <div className="max-w-6xl mx-auto mt-10 px-6">

        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-3xl font-bold text-green-700">
            Welcome, {user?.name || "User"} 👋
          </h2>

          <p className="mt-2 text-gray-600">
            Email: {user?.email}
          </p>

          <p className="text-gray-600">
            Role: {user?.role}
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          <div
            onClick={() => navigate("/appointment")}
            className="bg-white p-6 rounded-xl shadow-lg cursor-pointer hover:shadow-2xl transition"
          >
            <h2 className="text-2xl font-bold text-green-700">
              📅 Book Appointment
            </h2>

            <p className="mt-3 text-gray-600">
              Book an appointment with a doctor.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold text-blue-700">
              🩺 Health Records
            </h2>

            <p className="mt-3 text-gray-600">
              View your health history.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold text-yellow-700">
              💊 Medicines
            </h2>

            <p className="mt-3 text-gray-600">
              Medicine reminders and prescriptions.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold text-purple-700">
              📹 Telemedicine
            </h2>

            <p className="mt-3 text-gray-600">
              Consult doctors online.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold text-red-700">
              🚑 Emergency
            </h2>

            <p className="mt-3 text-gray-600">
              Emergency contacts and ambulance.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold text-indigo-700">
              👤 Profile
            </h2>

            <p className="mt-3 text-gray-600">
              View and update your profile.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}

export default Dashboard;