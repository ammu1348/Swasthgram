const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const Notification = require("../models/Notification");
const Payment = require("../models/Payment");
const User = require("../models/User");
const paymentRoutes = require("../routes/paymentRoutes");
const razorpayService = require("../services/razorpayService");
const { verifyCheckoutSignature } = require("../controllers/paymentController");

const KEY_SECRET = "payment-test-key-secret";
const WEBHOOK_SECRET = "payment-test-webhook-secret";

function request(port, method, path, token, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const isRaw = typeof body === "string";
    const bodyText =
      body === undefined ? null : isRaw ? body : JSON.stringify(body);
    const headers = { ...extraHeaders };

    if (token) headers.Authorization = `Bearer ${token}`;
    if (bodyText) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(bodyText);
    }

    const req = http.request(
      { hostname: "127.0.0.1", port, method, path, headers },
      (res) => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          responseBody += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            body: responseBody ? JSON.parse(responseBody) : null,
          });
        });
      }
    );

    req.on("error", reject);
    if (bodyText) req.write(bodyText);
    req.end();
  });
}

function checkoutSignature(orderId, paymentId) {
  return crypto
    .createHmac("sha256", KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

function webhookSignature(rawBody) {
  return crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
}

async function setupPaymentTest(t, dbName) {
  const previousEnv = {
    JWT_SECRET: process.env.JWT_SECRET,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
  };
  process.env.JWT_SECRET = "payment-routes-test-secret";
  process.env.RAZORPAY_KEY_ID = "rzp_test_swasthgram";
  process.env.RAZORPAY_KEY_SECRET = KEY_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;

  const orderCalls = [];
  let orderCounter = 0;
  razorpayService.__setOrderCreatorForTests(async (order) => {
    orderCounter += 1;
    orderCalls.push(order);
    return {
      id: `order_test_${orderCounter}`,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      status: "created",
    };
  });

  const mongoServer = await MongoMemoryServer.create();
  let server;

  t.after(async () => {
    razorpayService.__setOrderCreatorForTests(null);
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    await mongoServer.stop();
    for (const [name, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  await mongoose.connect(mongoServer.getUri(), { dbName });
  await Promise.all([
    Appointment.init(),
    Doctor.init(),
    Notification.init(),
    Payment.init(),
    User.init(),
  ]);

  const [patient, otherPatient, admin] = await User.create([
    {
      name: "Payment Patient",
      email: `patient-${dbName}@example.test`,
      role: "patient",
    },
    {
      name: "Other Patient",
      email: `other-${dbName}@example.test`,
      role: "patient",
    },
    {
      name: "Payment Admin",
      email: `admin-${dbName}@example.test`,
      role: "admin",
    },
  ]);

  const doctor = await Doctor.create({
    name: "Dr. Payment Test",
    hospital: "City Care Hospital",
    specialization: "General Physician",
    experience: 5,
    fee: 301,
    availableDays: ["Monday"],
    availableTime: "09:00 AM - 05:00 PM",
    city: "Gummidipundi",
    state: "TN",
    status: "Available",
    isVerified: true,
  });

  async function createAppointment(overrides = {}) {
    return Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      hospital: doctor.hospital,
      date: "2099-01-05",
      time: "10:00",
      status: "Pending",
      ...overrides,
    });
  }

  const app = express();
  // Mirror app.js: raw webhook body first, JSON parser second.
  app.use(
    "/api/payments/webhook",
    express.raw({ type: "application/json", limit: "1mb" })
  );
  app.use(express.json());
  app.use("/api/payments", paymentRoutes);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  const tokenFor = (user) =>
    jwt.sign(
      { id: String(user._id), role: user.role },
      process.env.JWT_SECRET
    );

  return {
    port: server.address().port,
    patient,
    otherPatient,
    admin,
    doctor,
    createAppointment,
    orderCalls,
    patientToken: tokenFor(patient),
    otherPatientToken: tokenFor(otherPatient),
    adminToken: tokenFor(admin),
  };
}

test("checkout signature verification accepts valid and rejects invalid signatures", () => {
  const signature = checkoutSignature("order_123", "pay_123");
  assert.equal(
    verifyCheckoutSignature("order_123", "pay_123", signature, KEY_SECRET),
    true
  );
  assert.equal(
    verifyCheckoutSignature("order_123", "pay_999", signature, KEY_SECRET),
    false
  );
  assert.equal(
    verifyCheckoutSignature("order_123", "pay_123", "bad", KEY_SECRET),
    false
  );
});

test(
  "payment order uses doctor fee and verification confirms appointment once",
  { timeout: 120000 },
  async (t) => {
    const ctx = await setupPaymentTest(t, "swasthgram_payment_verify_test");
    const appointment = await ctx.createAppointment();

    assert.equal(
      (
        await request(ctx.port, "POST", "/api/payments/orders", null, {
          appointmentId: String(appointment._id),
        })
      ).status,
      401
    );
    assert.equal(
      (
        await request(
          ctx.port,
          "POST",
          "/api/payments/orders",
          ctx.otherPatientToken,
          { appointmentId: String(appointment._id) }
        )
      ).status,
      403
    );

    const order = await request(
      ctx.port,
      "POST",
      "/api/payments/orders",
      ctx.patientToken,
      {
        appointmentId: String(appointment._id),
        amount: 1, // Client amount must be ignored.
      }
    );
    assert.equal(order.status, 201);
    assert.equal(order.body.amount, 30100);
    assert.equal(order.body.currency, "INR");
    assert.equal(order.body.keyId, "rzp_test_swasthgram");
    assert.equal(ctx.orderCalls.length, 1);
    assert.equal(ctx.orderCalls[0].amount, 30100);

    const badVerify = await request(
      ctx.port,
      "POST",
      "/api/payments/verify",
      ctx.patientToken,
      {
        razorpay_order_id: order.body.orderId,
        razorpay_payment_id: "pay_bad_signature",
        razorpay_signature: "invalid-signature",
      }
    );
    assert.equal(badVerify.status, 400);
    let storedAppointment = await Appointment.findById(appointment._id);
    assert.equal(storedAppointment.status, "Pending");
    assert.equal(storedAppointment.paymentStatus, "failed");

    const retryOrder = await request(
      ctx.port,
      "POST",
      "/api/payments/orders",
      ctx.patientToken,
      { appointmentId: String(appointment._id) }
    );
    assert.equal(retryOrder.status, 201);
    assert.notEqual(retryOrder.body.orderId, order.body.orderId);

    const verifyBody = {
      razorpay_order_id: retryOrder.body.orderId,
      razorpay_payment_id: "pay_success_1",
      razorpay_signature: checkoutSignature(
        retryOrder.body.orderId,
        "pay_success_1"
      ),
    };
    assert.equal(
      (
        await request(
          ctx.port,
          "POST",
          "/api/payments/verify",
          ctx.otherPatientToken,
          verifyBody
        )
      ).status,
      403
    );

    const verified = await request(
      ctx.port,
      "POST",
      "/api/payments/verify",
      ctx.patientToken,
      verifyBody
    );
    assert.equal(verified.status, 200);
    assert.equal(verified.body.alreadyPaid, false);

    storedAppointment = await Appointment.findById(appointment._id);
    assert.equal(storedAppointment.status, "Confirmed");
    assert.equal(storedAppointment.paymentStatus, "paid");
    assert.equal(storedAppointment.razorpayPaymentId, "pay_success_1");

    const storedPayment = await Payment.findOne({
      razorpayOrderId: retryOrder.body.orderId,
    });
    assert.equal(storedPayment.status, "paid");
    assert.equal(storedPayment.signatureVerified, true);
    assert.equal(
      await Notification.countDocuments({
        user: ctx.patient._id,
        type: "payment",
        refId: appointment._id,
      }),
      1
    );

    const verifiedAgain = await request(
      ctx.port,
      "POST",
      "/api/payments/verify",
      ctx.patientToken,
      verifyBody
    );
    assert.equal(verifiedAgain.status, 200);
    assert.equal(verifiedAgain.body.alreadyPaid, true);
    assert.equal(
      await Notification.countDocuments({
        user: ctx.patient._id,
        type: "payment",
        refId: appointment._id,
      }),
      1
    );

    const ownerStatus = await request(
      ctx.port,
      "GET",
      `/api/payments/appointment/${appointment._id}`,
      ctx.patientToken
    );
    assert.equal(ownerStatus.status, 200);
    assert.equal(ownerStatus.body.paymentStatus, "paid");
    assert.equal(
      (
        await request(
          ctx.port,
          "GET",
          `/api/payments/appointment/${appointment._id}`,
          ctx.otherPatientToken
        )
      ).status,
      403
    );
    assert.equal(
      (
        await request(
          ctx.port,
          "GET",
          `/api/payments/appointment/${appointment._id}`,
          ctx.adminToken
        )
      ).status,
      200
    );
  }
);

test(
  "Razorpay webhook verifies raw body and handles captured, failed and unknown events",
  { timeout: 120000 },
  async (t) => {
    const ctx = await setupPaymentTest(t, "swasthgram_payment_webhook_test");
    const capturedAppointment = await ctx.createAppointment();
    const capturedOrder = await request(
      ctx.port,
      "POST",
      "/api/payments/orders",
      ctx.patientToken,
      { appointmentId: String(capturedAppointment._id) }
    );
    assert.equal(capturedOrder.status, 201);

    const capturedBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_webhook_success",
            order_id: capturedOrder.body.orderId,
            amount: 30100,
            currency: "INR",
            status: "captured",
          },
        },
      },
    });

    assert.equal(
      (
        await request(
          ctx.port,
          "POST",
          "/api/payments/webhook",
          null,
          capturedBody,
          { "x-razorpay-signature": "invalid" }
        )
      ).status,
      400
    );

    const captured = await request(
      ctx.port,
      "POST",
      "/api/payments/webhook",
      null,
      capturedBody,
      { "x-razorpay-signature": webhookSignature(capturedBody) }
    );
    assert.equal(captured.status, 200);

    let storedAppointment = await Appointment.findById(
      capturedAppointment._id
    );
    assert.equal(storedAppointment.status, "Confirmed");
    assert.equal(storedAppointment.paymentStatus, "paid");
    assert.equal(
      await Notification.countDocuments({
        user: ctx.patient._id,
        type: "payment",
        refId: capturedAppointment._id,
      }),
      1
    );

    const capturedAgain = await request(
      ctx.port,
      "POST",
      "/api/payments/webhook",
      null,
      capturedBody,
      { "x-razorpay-signature": webhookSignature(capturedBody) }
    );
    assert.equal(capturedAgain.status, 200);
    assert.equal(
      await Notification.countDocuments({
        user: ctx.patient._id,
        type: "payment",
        refId: capturedAppointment._id,
      }),
      1
    );

    const failedAppointment = await ctx.createAppointment({ time: "11:00" });
    const failedOrder = await request(
      ctx.port,
      "POST",
      "/api/payments/orders",
      ctx.patientToken,
      { appointmentId: String(failedAppointment._id) }
    );
    const failedBody = JSON.stringify({
      event: "payment.failed",
      payload: {
        payment: {
          entity: {
            id: "pay_webhook_failed",
            order_id: failedOrder.body.orderId,
            amount: 30100,
            currency: "INR",
            status: "failed",
          },
        },
      },
    });
    assert.equal(
      (
        await request(
          ctx.port,
          "POST",
          "/api/payments/webhook",
          null,
          failedBody,
          { "x-razorpay-signature": webhookSignature(failedBody) }
        )
      ).status,
      200
    );
    storedAppointment = await Appointment.findById(failedAppointment._id);
    assert.equal(storedAppointment.status, "Pending");
    assert.equal(storedAppointment.paymentStatus, "failed");

    const unknownBody = JSON.stringify({ event: "refund.created", payload: {} });
    assert.equal(
      (
        await request(
          ctx.port,
          "POST",
          "/api/payments/webhook",
          null,
          unknownBody,
          { "x-razorpay-signature": webhookSignature(unknownBody) }
        )
      ).status,
      200
    );
  }
);

test(
  "payments degrade to 503 without Razorpay configuration",
  { timeout: 120000 },
  async (t) => {
    const ctx = await setupPaymentTest(t, "swasthgram_payment_config_test");
    const appointment = await ctx.createAppointment();

    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;

    const order = await request(
      ctx.port,
      "POST",
      "/api/payments/orders",
      ctx.patientToken,
      { appointmentId: String(appointment._id) }
    );
    assert.equal(order.status, 503);
    assert.equal(order.body.message, "Payments are not configured yet.");
    assert.equal(ctx.orderCalls.length, 0);

    const webhookBody = JSON.stringify({ event: "payment.captured" });
    const webhook = await request(
      ctx.port,
      "POST",
      "/api/payments/webhook",
      null,
      webhookBody,
      { "x-razorpay-signature": "anything" }
    );
    assert.equal(webhook.status, 503);
  }
);

test(
  "payment receipt is available to owner, admin and appointment doctor after payment",
  { timeout: 120000 },
  async (t) => {
    const ctx = await setupPaymentTest(t, "swasthgram_payment_receipt_test");
    const appointment = await ctx.createAppointment();

    // Unpaid appointment has no receipt yet.
    const unpaidReceipt = await request(
      ctx.port,
      "GET",
      `/api/payments/receipt/${appointment._id}`,
      ctx.patientToken
    );
    assert.equal(unpaidReceipt.status, 400);
    assert.equal(
      unpaidReceipt.body.message,
      "Receipt is available after payment."
    );

    const order = await request(
      ctx.port,
      "POST",
      "/api/payments/orders",
      ctx.patientToken,
      { appointmentId: String(appointment._id) }
    );
    assert.equal(order.status, 201);

    const verified = await request(
      ctx.port,
      "POST",
      "/api/payments/verify",
      ctx.patientToken,
      {
        razorpay_order_id: order.body.orderId,
        razorpay_payment_id: "pay_receipt_ABC123",
        razorpay_signature: checkoutSignature(
          order.body.orderId,
          "pay_receipt_ABC123"
        ),
      }
    );
    assert.equal(verified.status, 200);

    assert.equal(
      (
        await request(
          ctx.port,
          "GET",
          `/api/payments/receipt/${appointment._id}`,
          null
        )
      ).status,
      401
    );

    const ownerReceipt = await request(
      ctx.port,
      "GET",
      `/api/payments/receipt/${appointment._id}`,
      ctx.patientToken
    );
    assert.equal(ownerReceipt.status, 200);
    assert.match(
      ownerReceipt.body.receipt.receiptNumber,
      /^SG-\d{8}-ABC123$/
    );
    assert.equal(ownerReceipt.body.receipt.amount, 301);
    assert.equal(ownerReceipt.body.receipt.amountPaise, 30100);
    assert.equal(ownerReceipt.body.receipt.currency, "INR");
    assert.equal(
      ownerReceipt.body.receipt.razorpayPaymentId,
      "pay_receipt_ABC123"
    );
    assert.equal(
      ownerReceipt.body.receipt.razorpayOrderId,
      order.body.orderId
    );
    assert.equal(ownerReceipt.body.receipt.patientName, "Payment Patient");
    assert.equal(ownerReceipt.body.receipt.doctorName, "Dr. Payment Test");
    assert.equal(
      ownerReceipt.body.receipt.doctorSpecialization,
      "General Physician"
    );
    assert.equal(ownerReceipt.body.receipt.hospital, "City Care Hospital");
    assert.equal(ownerReceipt.body.receipt.appointmentStatus, "Confirmed");
    assert.equal(ownerReceipt.body.receipt.paymentStatus, "paid");
    assert.ok(ownerReceipt.body.receipt.paymentDate);

    assert.equal(
      (
        await request(
          ctx.port,
          "GET",
          `/api/payments/receipt/${appointment._id}`,
          ctx.otherPatientToken
        )
      ).status,
      403
    );
    assert.equal(
      (
        await request(
          ctx.port,
          "GET",
          `/api/payments/receipt/${appointment._id}`,
          ctx.adminToken
        )
      ).status,
      200
    );

    const doctorUser = await User.create({
      name: "Receipt Doctor",
      email: "receipt-doctor@example.test",
      role: "doctor",
    });
    await Doctor.findByIdAndUpdate(ctx.doctor._id, {
      userId: doctorUser._id,
    });
    const doctorToken = jwt.sign(
      { id: String(doctorUser._id), role: "doctor" },
      process.env.JWT_SECRET
    );
    assert.equal(
      (
        await request(
          ctx.port,
          "GET",
          `/api/payments/receipt/${appointment._id}`,
          doctorToken
        )
      ).status,
      200
    );

    const missingReceipt = await request(
      ctx.port,
      "GET",
      `/api/payments/receipt/${new mongoose.Types.ObjectId()}`,
      ctx.patientToken
    );
    assert.equal(missingReceipt.status, 404);
  }
);
