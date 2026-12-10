const express = require("express");
const abdmCallbackMiddleware = require("../middleware/abdmCallbackMiddleware");
const AbdmScanPay = require("../models/AbdmScanPay");
const AbdmAudit = require("../models/AbdmAudit");
const scanPay = require("../services/abdmScanPayService");

const router = express.Router();

async function recordCallback({ body, requestId, status, role, intent, data = {} }) {
  const openOrderRequestId =
    data.openOrderRequestId ||
    body?.openOrderRequestId ||
    body?.response?.requestId ||
    body?.acknowledgement?.openOrderRequestId;

  let order = null;
  if (openOrderRequestId) {
    order = await AbdmScanPay.findOne({ openOrderRequestId });
  }

  if (!order) {
    order = await AbdmScanPay.create({
      role,
      intent,
      status,
      openOrderRequestId,
      abhaAddress: body?.abhaAddress || body?.acknowledgement?.abhaAddress || "",
      hipId: data.hipId || "",
      hiuId: data.hiuId || "",
      counterId: body?.metaData?.counterId || null,
      procedures: body?.procedures || [],
      transactionId: body?.acknowledgement?.transactionId,
      orderNumber: body?.acknowledgement?.orderNumber,
    });
  } else {
    if (requestId && order.callbackRequestIds.includes(requestId)) {
      return order;
    }
    order.status = status;
    if (requestId && !order.callbackRequestIds.includes(requestId)) {
      order.callbackRequestIds.push(requestId);
    }
  }

  await order.save();

  await AbdmAudit.create({
    module: "scan-pay",
    requestId,
    transactionId: body?.acknowledgement?.transactionId,
    correlationId: openOrderRequestId ? String(openOrderRequestId) : undefined,
    direction: "inbound",
    status,
    metadata: data,
  }).catch((error) => {
    if (error?.code !== 11000) throw error;
  });

  return order;
}

router.post("/share/open-order", abdmCallbackMiddleware, async (req, res) => {
  try {
    const data = {
      hipId: req.headers["x-hip-id"] || req.body?.metaData?.hipId,
      hiuId: req.headers["x-hiu-id"] || req.body?.metaData?.hiuId,
    };
    await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: "OPEN_ORDER_REQUESTED",
      role: "hip",
      intent: "OPEN_PAYMENT_ORDER",
      data,
    });
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/on-share/open-order", abdmCallbackMiddleware, async (req, res) => {
  try {
    await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: req.body?.error ? "FAIL" : "OPEN_ORDERS_RECEIVED",
      role: "phr",
      intent: "OPEN_PAYMENT_ORDER",
      data: { openOrderRequestId: req.body?.response?.requestId },
    });
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/selection", abdmCallbackMiddleware, async (req, res) => {
  try {
    await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: "SELECTION_REQUESTED",
      role: "hip",
      intent: "PAYMENT_ORDER",
      data: {
        hipId: req.headers["x-hip-id"],
        openOrderRequestId: req.body?.openOrderRequestId,
      },
    });
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/on-selection", abdmCallbackMiddleware, async (req, res) => {
  try {
    const order = await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: req.body?.error ? "FAIL" : "PAYMENT_BUNDLE_RECEIVED",
      role: "phr",
      intent: "PAYMENT_ORDER",
      data: { openOrderRequestId: req.body?.openOrderRequestId },
    });

    if (!req.body?.error && req.body?.paymentBundle) {
      order.paymentBundle = req.body.paymentBundle;
      await order.save();
    }
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/scan-pay/order-status", abdmCallbackMiddleware, async (req, res) => {
  try {
    const acknowledgement = req.body?.acknowledgement;
    if (acknowledgement?.status) scanPay.validatePaymentStatus(acknowledgement.status);

    await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: acknowledgement?.status || "STATUS_REQUESTED",
      role: "hiu",
      intent: "PAYMENT_ORDER",
      data: {
        openOrderRequestId: acknowledgement?.openOrderRequestId,
        hiuId: req.headers["x-hiu-id"],
      },
    });
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/scan-pay/on-order-status", abdmCallbackMiddleware, async (req, res) => {
  try {
    const acknowledgement = req.body?.acknowledgement;
    if (acknowledgement?.status) scanPay.validatePaymentStatus(acknowledgement.status);

    const order = await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: acknowledgement?.status || "PENDING",
      role: "hiu",
      intent: "PAYMENT_ORDER",
      data: {
        openOrderRequestId: acknowledgement?.openOrderRequestId,
        hiuId: req.headers["x-hiu-id"],
      },
    });
    if (acknowledgement) {
      order.transactionId = acknowledgement.transactionId;
      order.orderNumber = acknowledgement.orderNumber;
      order.paymentDate = acknowledgement.paymentDate ? new Date(acknowledgement.paymentDate) : undefined;
      order.paymentReceiptLink = acknowledgement.paymentRecipetLink || acknowledgement.paymentReceiptLink;
      await order.save();
    }
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/scan-pay/notify", abdmCallbackMiddleware, async (req, res) => {
  try {
    const acknowledgement = req.body?.acknowledgement;
    if (!acknowledgement?.status) throw new Error("Payment status acknowledgement is required.");
    scanPay.validatePaymentStatus(acknowledgement.status);

    const order = await recordCallback({
      body: req.body,
      requestId: req.abdmCorrelationId,
      status: acknowledgement.status,
      role: "hiu",
      intent: "PAYMENT_ORDER",
      data: {
        openOrderRequestId: acknowledgement.openOrderRequestId,
        hiuId: req.headers["x-hiu-id"],
      },
    });
    order.transactionId = acknowledgement.transactionId;
    order.orderNumber = acknowledgement.orderNumber;
    order.paymentDate = acknowledgement.paymentDate ? new Date(acknowledgement.paymentDate) : undefined;
    order.paymentReceiptLink = acknowledgement.paymentRecipetLink || acknowledgement.paymentReceiptLink;
    await order.save();

    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/scan-pay/on-notify", abdmCallbackMiddleware, async (req, res) => {
  try {
    await AbdmAudit.create({
      module: "scan-pay",
      requestId: req.abdmCorrelationId,
      correlationId: req.body?.response?.requestId,
      direction: "inbound",
      status: "NOTIFICATION_ACKNOWLEDGED",
      metadata: { hipId: req.headers["x-hip-id"] },
    });
    res.status(202).json({ success: true, requestId: req.abdmCorrelationId });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
