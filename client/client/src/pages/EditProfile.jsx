import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function EditProfile() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState({
    age: "",
    gender: "Male",
    phone: "",
    address: "",
    bloodGroup: "",
    emergencyContact: "",
    profileImage: "",
  });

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

      setProfile({
        age: res.data.profile.age || "",
        gender: res.data.profile.gender || "Male",
        phone: res.data.profile.phone || "",
        address: res.data.profile.address || "",
        bloodGroup: res.data.profile.bloodGroup || "",
        emergencyContact:
          res.data.profile.emergencyContact || "",
        profileImage:
          res.data.profile.profileImage || "",
      });

    } catch (error) {
      console.error(error);
      alert("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  // ==========================
  // Update Profile
  // ==========================
  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        "http://localhost:5000/api/profile/update",
        profile,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/profile");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Update failed"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-green-50">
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
          👤 Edit Profile
        </h1>

        <input
          type="number"
          name="age"
          placeholder="Age"
          value={profile.age}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <select
          name="gender"
          value={profile.gender}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        >
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>

        <input
          type="text"
          name="phone"
          placeholder="Phone Number"
          value={profile.phone}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="bloodGroup"
          placeholder="Blood Group"
          value={profile.bloodGroup}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <textarea
          name="address"
          placeholder="Address"
          rows="3"
          value={profile.address}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="emergencyContact"
          placeholder="Emergency Contact"
          value={profile.emergencyContact}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />

        <input
          type="text"
          name="profileImage"
          placeholder="Profile Image URL"
          value={profile.profileImage}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-6"
        />

        <div className="flex gap-4">

          <button
            onClick={handleUpdate}
            className="flex-1 bg-green-700 hover:bg-green-800 text-white py-3 rounded-lg"
          >
            💾 Update Profile
          </button>

          <button
            onClick={() => navigate("/profile")}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
          >
            Cancel
          </button>

        </div>

      </div>

    </div>
  );
}

export default EditProfile;
    