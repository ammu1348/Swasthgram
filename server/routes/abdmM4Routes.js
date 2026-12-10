const express = require("express");
const protect = require("../middleware/authMiddleware");
const m4 = require("../services/abdmM4Service");
const AbdmProfessional = require("../models/AbdmProfessional");
const requireRoles = require("../middleware/roleMiddleware");

const router = express.Router();

async function proxyM4(req, res, method, path, extra = {}) {
  try {
    const result = await m4.m4Request(method, path, {
      body: req.method === "GET" ? undefined : req.body,
      hprToken: req.headers["x-hprid-auth"] || req.body?.hprToken,
      headers: extra.headers,
    });
    res.status(result.status).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

router.post("/aadhaar/generate-link", protect, (req, res) =>
  proxyM4(req, res, "POST", "/aadhaar/generateLink")
);
router.post("/aadhaar/is-authenticated", protect, (req, res) =>
  proxyM4(req, res, "POST", "/aadhaar/isAuthenticated")
);
router.post("/aadhaar/check-account", protect, (req, res) =>
  proxyM4(req, res, "POST", "/v1/registration/aadhaar/checkHpIdAccountExist")
);
router.post("/hpr/create", protect, (req, res) =>
  proxyM4(req, res, "POST", "/v2/registration/aadhaar/createHprIdWithPreVerified")
);

router.get("/masters/councils", protect, (req, res) =>
  proxyM4(req, res, "GET", "/apis/v1/masters/medical-councils")
);
router.post("/masters/courses", protect, (req, res) =>
  proxyM4(req, res, "POST", "/apis/v1/masters/courses")
);
router.get("/masters/states", protect, (req, res) =>
  proxyM4(req, res, "GET", "/apis/v1/masters/states")
);
router.get("/masters/districts", protect, (req, res) =>
  proxyM4(req, res, "GET", "/apis/v1/masters/district")
);

router.post("/professionals/register", protect, requireRoles("doctor", "admin"), async (req, res) => {
  try {
    const result = await m4.m4Request("POST", "/apis/v1/doctors/register-professional-new", {
      body: req.body,
      hprToken: req.body.hprToken,
    });
    if (result.ok) {
      await AbdmProfessional.findOneAndUpdate(
        { user: req.user.id },
        {
          user: req.user.id,
          hprId: result.body?.hprId,
          hprReferenceNumber: result.body?.referenceNumber,
          status: result.body?.status || "Submitted",
        },
        { upsert: true, new: true }
      );
    }
    res.status(result.status).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/professionals/documents-list", protect, requireRoles("doctor", "admin"), (req, res) =>
  proxyM4(req, res, "POST", "/apis/v1/doctors/fetch-documents-list")
);
router.post("/professionals/upload-document", protect, requireRoles("doctor", "admin"), (req, res) =>
  proxyM4(req, res, "POST", "/apis/v1/uploads/upload-document")
);
router.post("/professionals/info", protect, requireRoles("doctor", "admin"), (req, res) =>
  proxyM4(req, res, "POST", "/apis/v1/doctors/fetch-professional-info")
);

module.exports = router;
