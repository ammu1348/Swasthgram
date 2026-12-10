const test = require("node:test");
const assert = require("node:assert/strict");
const requireRoles = require("../middleware/roleMiddleware");

test("role middleware rejects unauthenticated users", () => {
  const middleware = requireRoles("admin");
  const res = {
    statusCode: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextCalled = false;
  middleware({}, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("role middleware allows configured role and rejects others", () => {
  const middleware = requireRoles("doctor", "admin");
  let nextCalled = false;
  middleware({ user: { role: "doctor" } }, {}, () => { nextCalled = true; });
  assert.equal(nextCalled, true);

  const res = {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  nextCalled = false;
  middleware({ user: { role: "patient" } }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
