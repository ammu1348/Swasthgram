const express = require("express");
const abdmCallbackMiddleware = require("../middleware/abdmCallbackMiddleware");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const AbdmAudit = require("../models/AbdmAudit");

const router = express.Router();

router.post("/transfer", abdmCallbackMiddleware, async (req, res) => {
  try {
    const transactionId = req.body?.transactionId;
    if (!transactionId) throw new Error("transactionId is required.");

    const existing = await AbdmRecordShare.findOne({ transactionId });
    if (!existing) {
      return res.status(409).json({
        success: false,
        message: "Transfer is not correlated to an accepted share transaction.",
      });
    }
    if (!existing.consent?.dataEraseAt) {
      return res.status(409).json({
        success: false,
        message: "Transfer is not covered by consent metadata.",
      });
    }
    if (new Date(existing.consent.dataEraseAt).getTime() <= Date.now()) {
      return res.status(409).json({
        success: false,
        message: "Consent has expired.",
      });
    }

    existing.status = "TRANSFER_ACCEPTED";
    existing.transferEntries = (req.body?.entries || []).map((entry) => ({
      careContextReference: entry.careContextReference,
      checksum: entry.checksum,
      media: entry.media,
      pageNumber: req.body.pageNumber,
      pageCount: req.body.pageCount,
    }));
    await existing.save();

    await AbdmAudit.create({
      module: "record-share",
      requestId: req.abdmCorrelationId,
      transactionId,
      direction: "inbound",
      status: "TRANSFER_ACCEPTED",
      metadata: {
        entryCount: existing.transferEntries.length,
        pageNumber: req.body.pageNumber,
        pageCount: req.body.pageCount,
      },
    });

    res.status(202).json({ success: true, transactionId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
