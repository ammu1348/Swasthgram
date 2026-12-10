import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";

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

  // ==========================
  // Fetch Profile
  // ==========================
  const fetchProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        API_BASE_URL + "/api/profile/my",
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
  }, []);

  useEffect(() => {
    void Promise.resolve().then(fetchProfile);
  }, [fetchProfile]);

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
        API_BASE_URL + "/api/profile/update",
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
      <div className="page-narrow">
        <div className="loading-state">Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center">
          👤 Edit Profile
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleUpdate();
          }}
        >
          <div>
            <label className="field-label" htmlFor="age">Age</label>
            <input
              id="age"
              type="number"
              name="age"
              placeholder="Age"
              value={profile.age}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="gender">Gender</label>
            <select
              id="gender"
              name="gender"
              value={profile.gender}
              onChange={handleChange}
              className="input"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              type="text"
              name="phone"
              placeholder="Phone Number"
              value={profile.phone}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="bloodGroup">Blood Group</label>
            <input
              id="bloodGroup"
              type="text"
              name="bloodGroup"
              placeholder="Blood Group"
              value={profile.bloodGroup}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="address">Address</label>
            <textarea
              id="address"
              name="address"
              placeholder="Address"
              rows="3"
              value={profile.address}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="emergencyContact">Emergency Contact</label>
            <input
              id="emergencyContact"
              type="text"
              name="emergencyContact"
              placeholder="Emergency Contact"
              value={profile.emergencyContact}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="profileImage">Profile Image URL</label>
            <input
              id="profileImage"
              type="text"
              name="profileImage"
              placeholder="Profile Image URL"
              value={profile.profileImage}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              className="btn btn-primary flex-1"
            >
              💾 Update Profile
            </button>

            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditProfile;
