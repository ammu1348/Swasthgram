const Profile = require("../models/Profile");

// ==========================
// Get My Profile
// ==========================
const getMyProfile = async (req, res) => {
  try {
    let profile = await Profile.findOne({
      user: req.user.id,
    });

    // Create profile if it doesn't exist
    if (!profile) {
      profile = await Profile.create({
        user: req.user.id,
      });
    }

    res.status(200).json({
      success: true,
      profile,
    });

  } catch (error) {
    console.error("Get Profile Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Update Profile
// ==========================
const updateProfile = async (req, res) => {
  try {
    let profile = await Profile.findOne({
      user: req.user.id,
    });

    // Create profile if not found
    if (!profile) {
      profile = await Profile.create({
        user: req.user.id,
      });
    }

    const {
      age,
      gender,
      phone,
      address,
      bloodGroup,
      emergencyContact,
      profileImage,
    } = req.body;

    profile.age = age;
    profile.gender = gender;
    profile.phone = phone;
    profile.address = address;
    profile.bloodGroup = bloodGroup;
    profile.emergencyContact = emergencyContact;
    profile.profileImage = profileImage;

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile,
    });

  } catch (error) {
    console.error("Update Profile Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Delete Profile
// ==========================
const deleteProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    await profile.deleteOne();

    res.status(200).json({
      success: true,
      message: "Profile deleted successfully",
    });

  } catch (error) {
    console.error("Delete Profile Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==========================
// Exports
// ==========================
module.exports = {
  getMyProfile,
  updateProfile,
  deleteProfile,
};