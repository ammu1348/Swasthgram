const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const requireCurrentAdmin = require("../middleware/adminAuthMiddleware");
const admin = require("../controllers/adminController");

const router = express.Router();

router.use(authMiddleware, requireCurrentAdmin, admin.auditAdminMutation);

router.get("/overview", admin.getOverview);
router.get("/patients", admin.getPatients);
router.get("/doctors", admin.getDoctors);
router.get("/applications", admin.getApplications);
router.get("/appointments", admin.getAppointments);
router.get("/emergencies", admin.getEmergencies);
router.get("/telemedicine", admin.getTelemedicine);
router.get("/medicines", admin.getMedicineCatalog);
router.get("/abdm/status", admin.getAbdmStatus);
router.get("/activity", admin.getActivity);

router.post(
  "/applications/:id/approve",
  admin.doctorApplicationController.approveDoctorApplication
);
router.post(
  "/applications/:id/reject",
  admin.doctorApplicationController.rejectDoctorApplication
);
router.patch(
  "/doctors/:id/verification",
  admin.doctorController.setDoctorVerificationStatus
);
router.put("/doctors/:id", admin.doctorController.updateDoctor);
router.delete("/doctors/:id", admin.doctorController.deleteDoctor);
router.post(
  "/appointments/:id/cancel",
  admin.appointmentController.cancelAppointment
);

router.post("/emergencies", admin.emergencyController.addEmergency);
router.put("/emergencies/:id", admin.emergencyController.updateEmergency);
router.delete("/emergencies/:id", admin.emergencyController.deleteEmergency);

router.post("/telemedicine", admin.telemedicineController.addTelemedicine);
router.put(
  "/telemedicine/:id",
  admin.telemedicineController.updateTelemedicine
);
router.delete(
  "/telemedicine/:id",
  admin.telemedicineController.deleteTelemedicine
);

router.post("/medicines", admin.createMedicineCatalogEntry);
router.put("/medicines/:id", admin.updateMedicineCatalogEntry);
router.delete("/medicines/:id", admin.deleteMedicineCatalogEntry);

module.exports = router;
