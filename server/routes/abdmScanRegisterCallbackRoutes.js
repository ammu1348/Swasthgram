const express = require("express");
const abdmCallbackMiddleware = require("../middleware/abdmCallbackMiddleware");
const scanRegister = require("../services/abdmScanRegisterService");
const AbdmScanRegister = require("../models/AbdmScanRegister");
const AbdmAudit = require("../models/AbdmAudit");

const router = express.Router();

router.post("/share", abdmCallbackMiddleware, async (req, res) => {
  try {
    const result = await scanRegister.recordShareCallback({
      body: req.body,
      headers: req.headers,
      requestId: req.abdmCorrelationId,
    });
    res.status(202).json({
      success: true,
      duplicate: result.duplicate,
      transactionId: result.transaction._id,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/on-share", abdmCallbackMiddleware, async (req, res) => {
  try {
    const acknowledgement = req.body?.acknowledgement;
    const requestId = req.abdmCorrelationId || req.body?.response?.requestId;
    if (!requestId) throw new Error("response.requestId is required.");

    const transaction = await AbdmScanRegister.findOne({ requestId });
    if (!transaction) {
      return res.status(409).json({
        success: false,
        message: "No pending scan-register transaction matches this callback.",
      });
    }
    if (acknowledgement?.status === "SUCCESS") {
      transaction.status = "LINKED";
      transaction.transactionId = req.body?.response?.requestId;
      transaction.tokenNumber = acknowledgement.profile?.tokenNumber;
      transaction.tokenExpiresAt = acknowledgement.profile?.expiry
        ? new Date(Date.now() + Number(acknowledgement.profile.expiry) * 1000)
        : undefined;
    } else {
      transaction.status = "FAILED";
    }
    await transaction.save();

    await AbdmAudit.create({
      module: "scan-register",
      requestId,
      transactionId: transaction.transactionId,
      direction: "inbound",
      status: transaction.status,
      metadata: { hasToken: Boolean(transaction.tokenNumber) },
    });
    res.status(202).json({ success: true, duplicate: false, transactionId: transaction._id });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
