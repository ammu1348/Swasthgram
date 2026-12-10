const express = require("express");
const protect = require("../middleware/authMiddleware");
const AbdmScanRegister = require("../models/AbdmScanRegister");
const scanRegister = require("../services/abdmScanRegisterService");
const requireRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/on-share", protect, requireRoles("doctor", "asha", "admin"), async (req, res) => {
  try {
    res.status(202).json(await scanRegister.submitOnShare(req.body));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/local/transactions", protect, async (req, res) => {
  const transactions = await AbdmScanRegister.find({
    $or: [{ localUser: req.user.id }, { localUser: { $exists: false } }],
  })
    .sort({ createdAt: -1 })
    .select("-abhaAddressHash -abhaNumberHash");
  res.json({ success: true, transactions });
});

module.exports = router;
