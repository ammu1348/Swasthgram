const express = require("express");
const protect = require("../middleware/authMiddleware");
const { abdmConfig } = require("../config/abdm");
const gateway = require("../services/abdmGatewayService");
const requireRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/config", protect, requireRoles("admin"), (req, res) => {
  res.json({
    success: true,
    environment: abdmConfig.environment,
    gatewayBaseUrl: abdmConfig.gatewayBaseUrl,
    m4BaseUrl: abdmConfig.m4BaseUrl,
    xCmId: abdmConfig.xCmId,
  });
});

router.post("/session", protect, requireRoles("admin"), async (req, res) => {
  try {
    const session = await gateway.createGatewaySession();
    res.json({ success: true, expiresIn: session.expiresIn });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/bridge-services", protect, requireRoles("admin"), async (req, res) => {
  try {
    res.status(200).json(await gateway.getBridgeServices());
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.patch("/bridge/url", protect, requireRoles("admin"), async (req, res) => {
  try {
    res.status(200).json(await gateway.updateBridgeUrl(req.body.url));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
