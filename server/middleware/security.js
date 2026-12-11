const cors = require("cors");
const helmet = require("helmet");
const rateLimitModule = require("express-rate-limit");

// express-rate-limit v7/v8 export the factory both as the module itself
// and as a named property; support either shape.
const rateLimit = rateLimitModule.rateLimit || rateLimitModule;

// Browser origins allowed to call this API. Override in production with
// CORS_ORIGIN="https://example.com,https://admin.example.com" if the
// frontend ever moves; no Render change is needed for the current site.
const DEFAULT_CORS_ORIGINS = [
  "https://swasthgram.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
];

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

function parseCorsOrigins(value) {
  if (!value) return DEFAULT_CORS_ORIGINS;
  const origins = value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS;
}

function tooManyRequests(req, res) {
  return res.status(429).json({
    success: false,
    message: "Too many requests, please try again later.",
  });
}

/**
 * Apply the API security middleware stack to an Express app:
 * trust proxy (Render), Helmet headers, CORS allowlist and rate limits.
 *
 * Options exist so tests can use tight limits; production uses defaults:
 * - corsOrigins: array of allowed browser origins
 * - windowMs: rate-limit window (default 15 minutes)
 * - globalLimit: requests per IP per window for the whole API (300)
 * - authLimit: requests per IP per window for /api/auth (20)
 * - skipRateLimit: function(req) => boolean. By default limiters are
 *   inert when NODE_ENV=test so test suites are never throttled.
 */
function applySecurity(app, options = {}) {
  const allowedOrigins =
    options.corsOrigins || parseCorsOrigins(process.env.CORS_ORIGIN);
  const windowMs = options.windowMs || FIFTEEN_MINUTES_MS;
  const skipRateLimit =
    options.skipRateLimit || (() => process.env.NODE_ENV === "test");

  // Render terminates TLS at its proxy; without this every visitor would
  // share the proxy's IP and one rate-limit bucket.
  app.set("trust proxy", 1);

  app.use(
    helmet({
      // The frontend is on a different origin and downloads health-record
      // files from this API, so the default same-origin resource policy
      // is relaxed to cross-origin. Data is still protected by auth and
      // the CORS allowlist below; all other Helmet defaults stay on.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header: curl, Render health checks and server-to-
        // server ABDM callbacks. CORS only governs browsers, so allow.
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        // Unknown browser origin: send no CORS headers and let the
        // browser block the response instead of erroring the request.
        return callback(null, false);
      },
    })
  );

  const limiterDefaults = {
    windowMs,
    standardHeaders: true,
    legacyHeaders: false,
    handler: tooManyRequests,
  };

  // Generous global cap: normal use never reaches it, abusive loops do.
  // /health is exempt so hosting health checks can never be throttled.
  app.use(
    rateLimit({
      ...limiterDefaults,
      limit: options.globalLimit || 300,
      skip: (req) => req.path === "/health" || skipRateLimit(req),
    })
  );

  // Stricter cap on authentication endpoints to blunt credential
  // stuffing and password guessing.
  app.use(
    "/api/auth",
    rateLimit({
      ...limiterDefaults,
      limit: options.authLimit || 20,
      skip: skipRateLimit,
    })
  );

  return app;
}

module.exports = { applySecurity, parseCorsOrigins, DEFAULT_CORS_ORIGINS };
