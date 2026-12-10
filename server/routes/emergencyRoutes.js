const express = require("express");
const router = express.Router();

const {
  addEmergency,
  getEmergencies,
  getEmergencyById,
  updateEmergency,
  deleteEmergency,
} = require("../controllers/emergencyController");

const authMiddleware = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");


// ==========================
// Add Emergency Contact
// POST /api/emergency/add
// ==========================
router.post(
  "/add",
  authMiddleware,
  requireRoles("admin"),
  addEmergency
);


// ==========================
// Get All Emergency Contacts
// GET /api/emergency
// ==========================
router.get(
  "/",
  getEmergencies
);


// ==========================
// Get Single Emergency
// GET /api/emergency/:id
// ==========================
router.get(
  "/:id",
  getEmergencyById
);


// ==========================
// Update Emergency
// PUT /api/emergency/:id
// ==========================
router.put(
  "/:id",
  authMiddleware,
  requireRoles("admin"),
  updateEmergency
);


// ==========================
// Delete Emergency
// DELETE /api/emergency/:id
// ==========================
router.delete(
  "/:id",
  authMiddleware,
  requireRoles("admin"),
  deleteEmergency
);


module.exports = router;