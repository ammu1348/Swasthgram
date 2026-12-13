let fetchForTests = null;

function getMlServiceUrl() {
  return (process.env.ML_SERVICE_URL || "").replace(/\/$/, "");
}

function isMlConfigured() {
  return Boolean(getMlServiceUrl());
}

function mlNotConfiguredError() {
  const error = new Error("ML service is not configured yet.");
  error.code = "ML_NOT_CONFIGURED";
  error.statusCode = 503;
  return error;
}

// Forward a request to the Python ML service. Render free-tier services
// sleep, so the first call can take up to a minute; timeout is generous.
async function callMlService(path, { method = "GET", body } = {}) {
  const baseUrl = getMlServiceUrl();
  if (!baseUrl && !fetchForTests) {
    throw mlNotConfiguredError();
  }

  const fetchImpl = fetchForTests || global.fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);

  try {
    const headers = {};
    if (body) headers["Content-Type"] = "application/json";
    if (process.env.ML_API_KEY) headers["X-ML-API-Key"] = process.env.ML_API_KEY;
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: Object.keys(headers).length ? headers : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const error = new Error(
        (data && (data.detail || data.message)) ||
          "ML service request failed."
      );
      error.statusCode =
        response.status === 400 || response.status === 422
          ? 400
          : response.status === 503
            ? 503
            : 502;
      throw error;
    }

    return data;
  } catch (error) {
    if (error.statusCode) throw error;
    const unavailable = new Error(
      "ML service is unavailable right now. Please try again in a minute."
    );
    unavailable.statusCode = 503;
    throw unavailable;
  } finally {
    clearTimeout(timeout);
  }
}

// Test seam: mlRoutes.test.js injects a fake fetch so the suite never
// calls the real ML service. Production code never sets it.
function __setFetchForTests(fetchImpl) {
  fetchForTests = fetchImpl;
}

module.exports = {
  getMlServiceUrl,
  isMlConfigured,
  mlNotConfiguredError,
  callMlService,
  __setFetchForTests,
};
