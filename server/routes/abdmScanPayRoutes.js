const express = require("express");
const protect = require("../middleware/authMiddleware");
const AbdmScanPay = require("../models/AbdmScanPay");
const AbdmAudit = require("../models/AbdmAudit");
const scanPay = require("../services/abdmScanPayService");
const requireRoles = require("../middleware/roleMiddleware");

const router = express.Router();
router.use(protect, requireRoles("patient", "doctor", "asha", "admin"));

router.post("/open-order/share", protect, async (req, res) => {
  try {
    const phrToken = scanPay.requirePhrAuthToken(req);
    const hiuId = req.headers["x-hiu-id"];
    res.status(202).json(await scanPay.shareOpenOrder({
      hiuId,
      phrToken,
      body: req.body,
    }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/open-order/on-share", protect, async (req, res) => {
  try {
    res.status(202).json(await scanPay.submitOpenOrders({ body: req.body }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/selection", protect, async (req, res) => {
  try {
    const phrToken = scanPay.requirePhrAuthToken(req);
    const hiuId = req.headers["x-hiu-id"];
    res.status(202).json(await scanPay.selectPayment({
      hiuId,
      phrToken,
      body: req.body,
    }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/selection/on-selection", protect, async (req, res) => {
  try {
    res.status(202).json(await scanPay.submitPaymentBundle({ body: req.body }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/order-status", protect, async (req, res) => {
  try {
    const phrToken = scanPay.requirePhrAuthToken(req);
    const hiuId = req.headers["x-hiu-id"];
    res.status(202).json(await scanPay.queryOrderStatus({
      hiuId,
      phrToken,
      body: req.body,
    }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/notify", protect, async (req, res) => {
  try {
    const hipId = req.headers["x-hip-id"];
    res.status(202).json(await scanPay.notifyPayment({ hipId, body: req.body }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/details", protect, async (req, res) => {
  try {
    const token = scanPay.requirePhrAuthToken(req);
    res.status(200).json(await scanPay.getPaymentDetails({
      phrToken: token,
      status: req.query.status,
      limit: req.query.limit,
      offset: req.query.offset,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.patch("/version", protect, async (req, res) => {
  try {
    res.status(200).json(await scanPay.updateScanPayVersion({ body: req.body }));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/local/orders", protect, async (req, res) => {
  const orders = await AbdmScanPay.find({ owner: req.user.id })
    .sort({ createdAt: -1 })
    .select("-callbackRequestIds");
  res.json({ success: true, orders });
});

module.exports = router;
