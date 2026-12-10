const express = require("express");
const protect = require("../middleware/authMiddleware");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const recordShare = require("../services/abdmRecordShareService");
const requireRoles = require("../middleware/roleMiddleware");

const router = express.Router();
router.use(protect, requireRoles("patient", "doctor", "asha", "admin"));

router.post("/share", async (req, res) => {
  try {
    const phrToken = recordShare.requirePhrAuthToken(req);
    const hiuId = req.headers["x-hiu-id"];
    const body = req.body;
    if (!body?.consent || body.consent.permission?.accessMode !== "VIEW") {
      return res.status(400).json({ success: false, message: "Explicit VIEW consent is required." });
    }

    res.status(202).json(await recordShare.sharePatientRecords({
      hiuId,
      phrToken,
      body,
    }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/on-share", async (req, res) => {
  try {
    const hiuId = req.headers["x-hiu-id"];
    res.status(202).json(await recordShare.replyToShare({ hiuId, body: req.body }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/notify", async (req, res) => {
  try {
    const hiuId = req.headers["x-hiu-id"];
    res.status(202).json(await recordShare.notifyTransfer({ hiuId, body: req.body }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/audit-history", async (req, res) => {
  try {
    const token = recordShare.requirePhrAuthToken(req);
    res.status(200).json(await recordShare.getAuditHistory({
      token,
      limit: req.query.limit,
      offset: req.query.offset,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/local/history", async (req, res) => {
  const records = await AbdmRecordShare.find({ owner: req.user.id })
    .sort({ createdAt: -1 })
    .select("-dataPushUrl -callbackRequestIds");
  res.json({ success: true, records });
});

module.exports = router;
