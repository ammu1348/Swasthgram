const crypto = require("crypto");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const Payment = require("../models/Payment");
const User = require("../models/User");
const { createNotification } = require("./notificationController");
const {
  getRazorpayConfig,
  isRazorpayConfigured,
  createRazorpayOrder,
} = require("../services/razorpayService");

function notConfigured(res) {
  return res.status(503).json({
    success: false,
    message: "Payments are not configured yet.",
  });
}

function signatureMatches(payload, signature, secret) {
  if (
    typeof payload !== "string" ||
    typeof signature !== "string" ||
    !signature ||
    !secret
  ) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");
  const signatureBuffer = Buffer.from(signature, "utf8");

  return (
    expectedBuffer.length === signatureBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, signatureBuffer)
  );
}

function verifyCheckoutSignature(orderId, paymentId, signature, secret) {
  return signatureMatches(`${orderId}|${paymentId}`, signature, secret);
}

function paymentResponse(payment) {
  return {
    id: payment._id,
    appointment: payment.appointment,
    amount: payment.amount,
    currency: payment.currency,
    razorpayOrderId: payment.razorpayOrderId,
    razorpayPaymentId: payment.razorpayPaymentId,
    status: payment.status,
    signatureVerified: payment.signatureVerified,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

async function notifyPaymentSuccess(payment, appointment) {
  try {
    await createNotification({
      user: payment.patient,
      type: "payment",
      title: "Payment successful",
      body: `Your payment of ₹${(payment.amount / 100).toFixed(2)} for the appointment on ${appointment.date} at ${appointment.time} was successful. Your appointment is confirmed.`,
      refId: appointment._id,
    });
  } catch (error) {
    // createNotification is best-effort and should not throw; keep payment
    // success independent from notification delivery either way.
    console.error("Payment Notification Error:", error);
  }
}

async function reconcilePaidAppointment(payment) {
  const appointment = await Appointment.findById(payment.appointment);
  if (!appointment) return null;

  const updates = {
    paymentStatus: "paid",
    payment: payment._id,
    razorpayOrderId: payment.razorpayOrderId,
    razorpayPaymentId: payment.razorpayPaymentId,
  };

  // Never resurrect a cancelled appointment because a late webhook or a
  // duplicate verification arrived after cancellation.
  if (appointment.status === "Pending") {
    updates.status = "Confirmed";
  }

  return Appointment.findByIdAndUpdate(
    appointment._id,
    { $set: updates },
    { new: true, runValidators: true }
  );
}

/**
 * Mark a payment paid exactly once. The conditional update is the claim:
 * whichever path arrives first (checkout verify or webhook) performs the
 * appointment update + notification; later duplicates only reconcile the
 * appointment fields and report alreadyPaid.
 */
async function markPaymentPaid(payment, razorpayPaymentId) {
  const claimedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: "paid" } },
    {
      $set: {
        status: "paid",
        razorpayPaymentId,
        signatureVerified: true,
      },
    },
    { new: true, runValidators: true }
  );

  if (!claimedPayment) {
    const existingPayment = await Payment.findById(payment._id);
    const appointment = existingPayment
      ? await reconcilePaidAppointment(existingPayment)
      : null;
    return { payment: existingPayment, appointment, alreadyPaid: true };
  }

  const appointment = await reconcilePaidAppointment(claimedPayment);
  if (appointment) {
    await notifyPaymentSuccess(claimedPayment, appointment);
  }

  return { payment: claimedPayment, appointment, alreadyPaid: false };
}

async function markPaymentFailed(payment, razorpayPaymentId) {
  const failedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: "paid" } },
    {
      $set: {
        status: "failed",
        ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      },
    },
    { new: true, runValidators: true }
  );

  if (!failedPayment) {
    return Payment.findById(payment._id);
  }

  await Appointment.findOneAndUpdate(
    {
      _id: failedPayment.appointment,
      paymentStatus: { $ne: "paid" },
    },
    {
      $set: {
        paymentStatus: "failed",
        payment: failedPayment._id,
        razorpayOrderId: failedPayment.razorpayOrderId,
        ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      },
    },
    { new: true, runValidators: true }
  );

  return failedPayment;
}

const createPaymentOrder = async (req, res) => {
  try {
    if (!isRazorpayConfigured()) {
      return notConfigured(res);
    }

    const appointmentId = req.body?.appointmentId;
    if (!appointmentId || !mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid appointmentId.",
      });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    if (String(appointment.patient) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You can only pay for your own appointment.",
      });
    }

    if (appointment.status === "Cancelled") {
      return res.status(409).json({
        success: false,
        message: "A cancelled appointment cannot be paid for.",
      });
    }

    if (appointment.paymentStatus === "paid") {
      return res.status(409).json({
        success: false,
        message: "This appointment is already paid.",
      });
    }

    const doctor = await Doctor.findById(appointment.doctor);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found for this appointment.",
      });
    }

    // Amount is always computed on the server from the doctor's fee.
    // Anything the client sends about price is ignored.
    const amount = Math.round(Number(doctor.fee) * 100);
    if (!Number.isFinite(amount) || amount < 100) {
      return res.status(409).json({
        success: false,
        message: "This doctor's consultation fee is not payable online.",
      });
    }

    const currency = "INR";
    const existingPayment = await Payment.findOne({
      appointment: appointment._id,
      patient: req.user.id,
      status: "created",
      amount,
      currency,
    }).sort({ createdAt: -1 });

    if (existingPayment) {
      return res.status(200).json({
        success: true,
        message: "Payment order ready.",
        orderId: existingPayment.razorpayOrderId,
        amount: existingPayment.amount,
        currency: existingPayment.currency,
        keyId: getRazorpayConfig().keyId,
        payment: paymentResponse(existingPayment),
      });
    }

    const order = await createRazorpayOrder({
      amount,
      currency,
      receipt: `appt_${appointment._id}`,
      notes: {
        appointmentId: String(appointment._id),
        patientId: String(req.user.id),
        doctorId: String(doctor._id),
      },
    });

    if (!order?.id) {
      return res.status(502).json({
        success: false,
        message: "Payment provider did not create an order.",
      });
    }

    const payment = await Payment.create({
      appointment: appointment._id,
      patient: req.user.id,
      doctor: doctor._id,
      amount,
      currency,
      razorpayOrderId: order.id,
      status: "created",
    });

    await Appointment.findByIdAndUpdate(appointment._id, {
      $set: {
        payment: payment._id,
        razorpayOrderId: order.id,
        // A fresh order after a failed attempt is payable again.
        paymentStatus: "unpaid",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Payment order created.",
      orderId: order.id,
      amount,
      currency,
      keyId: getRazorpayConfig().keyId,
      payment: paymentResponse(payment),
    });
  } catch (error) {
    if (error.code === "PAYMENTS_NOT_CONFIGURED") {
      return notConfigured(res);
    }
    console.error("Create Payment Order Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not start payment. Please try again.",
    });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { keySecret } = getRazorpayConfig();
    if (!isRazorpayConfigured()) {
      return notConfigured(res);
    }

    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = req.body || {};

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are incomplete.",
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    if (String(payment.patient) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You can only verify your own payment.",
      });
    }

    const validSignature = verifyCheckoutSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      keySecret
    );

    if (!validSignature) {
      await markPaymentFailed(payment, razorpayPaymentId);
      return res.status(400).json({
        success: false,
        message: "Payment verification failed.",
      });
    }

    const result = await markPaymentPaid(payment, razorpayPaymentId);

    return res.status(200).json({
      success: true,
      message: result.alreadyPaid
        ? "Payment already verified."
        : "Payment successful. Appointment confirmed.",
      alreadyPaid: result.alreadyPaid,
      payment: paymentResponse(result.payment),
      appointment: result.appointment,
    });
  } catch (error) {
    console.error("Verify Payment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Payment verification could not be completed.",
    });
  }
};

const handleRazorpayWebhook = async (req, res) => {
  try {
    const { webhookSecret } = getRazorpayConfig();
    if (!webhookSecret) {
      return notConfigured(res);
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : typeof req.body === "string"
        ? req.body
        : null;

    if (rawBody === null) {
      return res.status(400).json({
        success: false,
        message: "Webhook body must be raw JSON.",
      });
    }

    const signature = req.headers["x-razorpay-signature"];
    if (!signatureMatches(rawBody, signature, webhookSecret)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    let event;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Webhook body must be valid JSON.",
      });
    }

    const entity = event?.payload?.payment?.entity;
    if (
      (event?.event === "payment.captured" ||
        event?.event === "payment.failed") &&
      entity?.order_id
    ) {
      const payment = await Payment.findOne({
        razorpayOrderId: entity.order_id,
      });

      if (payment) {
        if (event.event === "payment.captured") {
          const amountMatches = Number(entity.amount) === payment.amount;
          const currencyMatches = entity.currency === payment.currency;
          if (amountMatches && currencyMatches && entity.id) {
            await markPaymentPaid(payment, entity.id);
          } else {
            console.error(
              "Razorpay Webhook Amount Mismatch:",
              payment.razorpayOrderId
            );
          }
        } else {
          await markPaymentFailed(payment, entity.id);
        }
      }
    }

    // Unknown/unmatched events are acknowledged so Razorpay does not keep
    // retrying events this app intentionally does not process.
    return res.status(200).json({ success: true, received: true });
  } catch (error) {
    console.error("Razorpay Webhook Error:", error);
    return res.status(500).json({
      success: false,
      message: "Webhook could not be processed.",
    });
  }
};

const getAppointmentPayment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({
        success: false,
        message: "Appointment ID is invalid.",
      });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    if (
      req.user.role !== "admin" &&
      String(appointment.patient) !== String(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only view your own payment status.",
      });
    }

    const payment = await Payment.findOne({
      appointment: appointment._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      appointmentId: appointment._id,
      appointmentStatus: appointment.status,
      paymentStatus: appointment.paymentStatus || "unpaid",
      payment: payment ? paymentResponse(payment) : null,
    });
  } catch (error) {
    console.error("Get Appointment Payment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load payment status.",
    });
  }
};

/**
 * Stable, human-readable receipt number derived only from the stored
 * payment record, e.g. SG-20261211-EEBKY1. No separate counter is kept,
 * so the same payment always produces the same receipt number.
 */
function buildReceiptNumber(payment) {
  const created = payment.createdAt ? new Date(payment.createdAt) : new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(created);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  const suffixSource = String(
    payment.razorpayPaymentId || payment.razorpayOrderId || payment._id || ""
  )
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase();
  const suffix = suffixSource.slice(-6).padStart(6, "0");
  return `SG-${values.year}${values.month}${values.day}-${suffix}`;
}

const getPaymentReceipt = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({
        success: false,
        message: "Appointment ID is invalid.",
      });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    let allowed =
      req.user.role === "admin" ||
      String(appointment.patient) === String(req.user.id);

    if (!allowed && req.user.role === "doctor") {
      const doctorProfile = await Doctor.findOne({ userId: req.user.id })
        .select("_id")
        .lean();
      allowed =
        Boolean(doctorProfile) &&
        String(doctorProfile._id) === String(appointment.doctor);
    }

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "You can only view your own payment receipt.",
      });
    }

    if (appointment.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Receipt is available after payment.",
      });
    }

    let payment = null;
    if (appointment.payment) {
      payment = await Payment.findOne({
        _id: appointment.payment,
        appointment: appointment._id,
        status: "paid",
      });
    }
    if (!payment) {
      payment = await Payment.findOne({
        appointment: appointment._id,
        status: "paid",
      }).sort({ createdAt: -1 });
    }

    if (!payment) {
      return res.status(400).json({
        success: false,
        message: "Receipt is available after payment.",
      });
    }

    const [patient, doctor] = await Promise.all([
      User.findById(appointment.patient).select("name email").lean(),
      Doctor.findById(appointment.doctor)
        .select("name specialization hospital")
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      receipt: {
        receiptNumber: buildReceiptNumber(payment),
        patientName: patient?.name || "Patient",
        patientEmail: patient?.email || "",
        doctorName: doctor?.name || "Doctor",
        doctorSpecialization: doctor?.specialization || "",
        hospital: appointment.hospital || doctor?.hospital || "",
        appointmentId: appointment._id,
        appointmentDate: appointment.date,
        appointmentTime: appointment.time,
        appointmentStatus: appointment.status,
        amount: payment.amount / 100,
        amountPaise: payment.amount,
        currency: payment.currency,
        paymentStatus: "paid",
        razorpayPaymentId: payment.razorpayPaymentId,
        razorpayOrderId: payment.razorpayOrderId,
        // updatedAt is when the payment record was marked paid.
        paymentDate: payment.updatedAt || payment.createdAt,
      },
    });
  } catch (error) {
    console.error("Get Payment Receipt Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load payment receipt.",
    });
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  handleRazorpayWebhook,
  getAppointmentPayment,
  getPaymentReceipt,
  buildReceiptNumber,
  verifyCheckoutSignature,
  signatureMatches,
};
