const express = require("express");
const router = express.Router();

const {
  addMedicine,
  getMyMedicines,
  getMedicineById,
  updateMedicine,
  deleteMedicine,
} = require("../controllers/medicineController");

const authMiddleware = require("../middleware/authMiddleware");

// ==========================
// Add Medicine
// POST /api/medicines/add
// ==========================
router.post("/add", authMiddleware, addMedicine);

// ==========================
// Get My Medicines
// GET /api/medicines/my
// ==========================
router.get("/my", authMiddleware, getMyMedicines);

// ==========================
// Get Single Medicine
// GET /api/medicines/:id
// ==========================
router.get("/:id", authMiddleware, getMedicineById);

// ==========================
// Update Medicine
// PUT /api/medicines/:id
// ==========================
router.put("/:id", authMiddleware, updateMedicine);

// ==========================
// Delete Medicine
// DELETE /api/medicines/:id
// ==========================
router.delete("/:id", authMiddleware, deleteMedicine);

module.exports = router;