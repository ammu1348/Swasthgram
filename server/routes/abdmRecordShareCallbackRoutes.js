const express = require("express");
const abdmCallbackMiddleware = require("../middleware/abdmCallbackMiddleware");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const AbdmAudit = require("../models/AbdmAudit");
const recordShare = require("../services/abdmRecordShareService");

const router = express.Router();

router.post("/share", abdmCallbackMiddleware, async (req, res) => {
  try {
    const transactionId = req.body?.transactionId;
    const result = await recordShare.recordInboundCallback({
      moduleStatus: "RECORD_SHARE_REQUESTED",
      transactionId,
      requestId: req.abdmCorrelationId,
      direction: "hiu",
      metadata: {
        hiuId: req.headers["x-hiu-id"],
        sharedRecordCount: req.body?.sharedRecordCount,
        careContextCount: req.body?.consent?.careContexts?.length || 0,
      },
    });
    if (!result.duplicate) {
      result.record.consent = req.body?.consent || {};
      await result.record.save();
    }
    res.status(202).json({ success: true, duplicate: result.duplicate, transactionId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/on-share", abdmCallbackMiddleware, async (req, res) => {
  try {
    const transactionId = req.body?.hiRequest?.transactionId;
    const result = await recordShare.recordInboundCallback({
      moduleStatus: "ON_SHARE_RECEIVED",
      transactionId,
      requestId: req.abdmCorrelationId,
      direction: "phr",
      metadata: {
        hasDataPushUrl: Boolean(req.body?.hiRequest?.dataPushUrl),
        hasKeyMaterial: Boolean(req.body?.hiRequest?.keyMaterial),
      },
    });
    if (!result.duplicate) {
      result.record.dataPushUrl = req.body?.hiRequest?.dataPushUrl || "";
      result.record.keyMaterialReceived = Boolean(req.body?.hiRequest?.keyMaterial);
      await result.record.save();
    }
    res.status(202).json({ success: true, duplicate: result.duplicate, transactionId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/on-notify", abdmCallbackMiddleware, async (req, res) => {
  try {
    const transactionId = req.body?.notification?.transactionId;
    const statusNotification = req.body?.notification?.statusNotification;
    if (!transactionId) throw new Error("transactionId is required.");
    const existing = await AbdmRecordShare.findOne({ transactionId });
    if (!existing) {
      return res.status(409).json({ success: false, message: "Unknown record-share transaction." });
    }
    existing.status = statusNotification?.sessionStatus || "FAILED";
    existing.statusResponses = statusNotification?.statusResponses || [];
    await existing.save();

    await AbdmAudit.create({
      module: "record-share",
      requestId: req.abdmCorrelationId,
      transactionId,
      direction: "inbound",
      status: existing.status,
      metadata: { responseCount: existing.statusResponses.length },
    });
    res.status(202).json({ success: true, transactionId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
