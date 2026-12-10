const express = require("express");
const router = express.Router();

const {
  addMedicine,
  createPrescription,
  deleteMedicine,
  getMedicineById,
  getMyMedicines,
  getMyPrescriptions,
  updateMedicine,
  updateMedicineStatus,
} = require("../controllers/medicineController");
const authMiddleware = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");

router.post(
  "/prescriptions",
  authMiddleware,
  requireRoles("doctor"),
  createPrescription
);
router.get(
  "/prescriptions/my",
  authMiddleware,
  requireRoles("doctor"),
  getMyPrescriptions
);
router.get("/my", authMiddleware, requireRoles("patient"), getMyMedicines);
router.post("/add", authMiddleware, requireRoles("patient"), addMedicine);
router.patch(
  "/:id/status",
  authMiddleware,
  requireRoles("patient", "doctor"),
  updateMedicineStatus
);
router.get(
  "/:id",
  authMiddleware,
  requireRoles("patient", "doctor"),
  getMedicineById
);
router.put("/:id", authMiddleware, requireRoles("patient"), updateMedicine);
router.delete("/:id", authMiddleware, requireRoles("patient"), deleteMedicine);

module.exports = router;
