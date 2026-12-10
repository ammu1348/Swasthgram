const { redactSensitive, validateCallbackEnvelope } = require("../utils/abdmSecurity");
const { abdmConfig } = require("../config/abdm");

function abdmCallbackMiddleware(req, res, next) {
  try {
    validateCallbackEnvelope(req.body);
    const hipId = req.headers["x-hip-id"];
    const hiuId = req.headers["x-hiu-id"];
    if (abdmConfig.hipId && hipId && hipId !== abdmConfig.hipId) {
      throw new Error("Callback HIP ID does not match the configured HIP.");
    }
    if (abdmConfig.hiuId && hiuId && hiuId !== abdmConfig.hiuId) {
      throw new Error("Callback HIU ID does not match the configured HIU.");
    }
    const callbackRequestId = req.headers["request-id"];
    if (callbackRequestId) {
      req.abdmCorrelationId = String(callbackRequestId);
    }
    const correlationId =
      req.body?.response?.requestId ||
      req.body?.notification?.transactionId ||
      callbackRequestId ||
      req.body?.transactionId ||
      req.body?.hiRequest?.transactionId;
    if (correlationId) req.abdmCorrelationId = String(correlationId);
    console.info("ABDM callback received", JSON.stringify(redactSensitive(req.body)));
    next();
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

module.exports = abdmCallbackMiddleware;
