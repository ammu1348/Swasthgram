import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Profile() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  // ==========================
  // Fetch Profile
  // ==========================
  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/profile/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setProfile(res.data.profile);

    } catch (error) {
      console.error(error);
      alert("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Delete Profile
  // ==========================
  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete your profile?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        "http://localhost:5000/api/profile/delete",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/dashboard");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Delete failed"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-green-50">
        <h2 className="text-3xl font-bold text-green-700">
          Loading Profile...
        </h2>
      </div>
    );
  }

  return (
        <div className="min-h-screen bg-green-50 py-10">

      <div className="max-w-4xl mx-auto bg-white shadow-xl rounded-xl p-8">

        <div className="flex flex-col items-center">

          <img
            src={
              profile?.profileImage
                ? profile.profileImage
                : "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"
            }
            alt="Profile"
            className="w-36 h-36 rounded-full border-4 border-green-600"
          />

          <h1 className="text-4xl font-bold text-green-700 mt-4">
            {user?.name}
          </h1>

          <p className="text-gray-600 mt-2">
            {user?.email}
          </p>

        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-10">

          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold text-gray-700">Age</h3>
            <p>{profile?.age || "-"}</p>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold text-gray-700">Gender</h3>
            <p>{profile?.gender || "-"}</p>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold text-gray-700">Phone</h3>
            <p>{profile?.phone || "-"}</p>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold text-gray-700">Blood Group</h3>
            <p>{profile?.bloodGroup || "-"}</p>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg md:col-span-2">
            <h3 className="font-bold text-gray-700">Address</h3>
            <p>{profile?.address || "-"}</p>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg md:col-span-2">
            <h3 className="font-bold text-gray-700">
              Emergency Contact
            </h3>
            <p>{profile?.emergencyContact || "-"}</p>
          </div>

        </div>

        <div className="flex gap-4 mt-10">

          <button
            onClick={() => navigate("/edit-profile")}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg"
          >
            ✏️ Edit Profile
          </button>

          <button
            onClick={handleDelete}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg"
          >
            🗑️ Delete Profile
          </button>

        </div>

      </div>

    </div>
  );
}

export default Profile;