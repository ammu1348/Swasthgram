let orderCreatorForTests = null;

function getRazorpayConfig() {
  return {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  };
}

function isRazorpayConfigured() {
  const { keyId, keySecret } = getRazorpayConfig();
  return Boolean(keyId && keySecret);
}

function paymentsNotConfiguredError() {
  const error = new Error("Payments are not configured yet.");
  error.code = "PAYMENTS_NOT_CONFIGURED";
  error.statusCode = 503;
  return error;
}

async function createRazorpayOrder({ amount, currency, receipt, notes }) {
  if (orderCreatorForTests) {
    return orderCreatorForTests({ amount, currency, receipt, notes });
  }

  const { keyId, keySecret } = getRazorpayConfig();
  if (!keyId || !keySecret) {
    throw paymentsNotConfiguredError();
  }

  let Razorpay;
  try {
    // Lazy require: the API must still boot for bookings and every other
    // feature before the payment dependency/keys are set up.
    Razorpay = require("razorpay");
  } catch {
    throw paymentsNotConfiguredError();
  }

  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  return client.orders.create({
    amount,
    currency,
    receipt,
    notes,
  });
}

// Test seam: paymentRoutes.test.js injects a fake order creator so the
// suite never calls Razorpay's network API. Production code never sets it.
function __setOrderCreatorForTests(orderCreator) {
  orderCreatorForTests = orderCreator;
}

module.exports = {
  getRazorpayConfig,
  isRazorpayConfigured,
  paymentsNotConfiguredError,
  createRazorpayOrder,
  __setOrderCreatorForTests,
};
