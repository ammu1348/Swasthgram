const express = require("express");
const protect = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");
const {
  submitDoctorApplication,
  listPendingDoctorApplications,
  approveDoctorApplication,
  rejectDoctorApplication,
} = require("../controllers/doctorApplicationController");

const router = express.Router();

router.post("/", protect, requireRoles("patient"), submitDoctorApplication);
router.get(
  "/pending",
  protect,
  requireRoles("admin"),
  listPendingDoctorApplications
);
router.post(
  "/:id/approve",
  protect,
  requireRoles("admin"),
  approveDoctorApplication
);
router.post(
  "/:id/reject",
  protect,
  requireRoles("admin"),
  rejectDoctorApplication
);

module.exports = router;
