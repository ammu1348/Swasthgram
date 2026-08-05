const express = require("express");
const router = express.Router();

const {
  addTelemedicine,
  getTelemedicine,
  getTelemedicineById,
  updateTelemedicine,
  deleteTelemedicine,
} = require("../controllers/telemedicineController");

const authMiddleware = require("../middleware/authMiddleware");


// ==========================
// Add Telemedicine Meeting
// POST /api/telemedicine/add
// ==========================
router.post(
  "/add",
  authMiddleware,
  addTelemedicine
);



// ==========================
// Get All Meetings
// GET /api/telemedicine
// ==========================
router.get(
  "/",
  authMiddleware,
  getTelemedicine
);



// ==========================
// Get Single Meeting
// GET /api/telemedicine/:id
// ==========================
router.get(
  "/:id",
  authMiddleware,
  getTelemedicineById
);



// ==========================
// Update Meeting
// PUT /api/telemedicine/:id
// ==========================
router.put(
  "/:id",
  authMiddleware,
  updateTelemedicine
);



// ==========================
// Delete Meeting
// DELETE /api/telemedicine/:id
// ==========================
router.delete(
  "/:id",
  authMiddleware,
  deleteTelemedicine
);



module.exports = router;