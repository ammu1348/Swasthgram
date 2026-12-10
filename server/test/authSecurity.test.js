const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { registerUser } = require("../controllers/authController");
const {
  registerFirebaseUser,
  loginFirebaseUser,
} = require("../controllers/firebaseAuthController");
const protect = require("../middleware/authMiddleware");
const requireRoles = require("../middleware/roleMiddleware");

const firebaseAdminPath = require.resolve("../config/firebaseAdmin");
const firebaseMiddlewarePath = require.resolve(
  "../middleware/firebaseAuthMiddleware"
);

function createResponse() {
  return {
    statusCode: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function loadFirebaseMiddleware(
  t,
  decodedToken,
  linkedUser,
  verificationError
) {
  const previousAdminModule = require.cache[firebaseAdminPath];
  const previousMiddlewareModule = require.cache[firebaseMiddlewarePath];
  const previousFindOne = User.findOne;

  const firebaseAdminModule = new Module(firebaseAdminPath, module);
  firebaseAdminModule.exports = {
    auth: {
      verifyIdToken: async (token) => {
        assert.equal(token, "valid-firebase-token");
        if (verificationError) {
          throw verificationError;
        }
        return decodedToken;
      },
    },
  };
  firebaseAdminModule.loaded = true;

  require.cache[firebaseAdminPath] = firebaseAdminModule;
  delete require.cache[firebaseMiddlewarePath];
  User.findOne =
    typeof linkedUser === "function"
      ? linkedUser
      : async (query) => {
          assert.deepEqual(query, { firebaseUid: decodedToken.uid });
          return linkedUser;
        };

  const middleware = require(firebaseMiddlewarePath);

  t.after(() => {
    User.findOne = previousFindOne;
    delete require.cache[firebaseMiddlewarePath];
    delete require.cache[firebaseAdminPath];

    if (previousMiddlewareModule) {
      require.cache[firebaseMiddlewarePath] = previousMiddlewareModule;
    }

    if (previousAdminModule) {
      require.cache[firebaseAdminPath] = previousAdminModule;
    }
  });

  return middleware;
}

function useTestJwtSecret(t, secret) {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;

  t.after(() => {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  return secret;
}

test("public registration always creates a patient despite a supplied admin role", async () => {
  const previousFindOne = User.findOne;
  const previousCreate = User.create;
  let createdUser;

  User.findOne = async () => null;
  User.create = async (data) => {
    createdUser = data;
    return { _id: "user-123", ...data };
  };

  const res = createResponse();

  try {
    await registerUser(
      {
        body: {
          name: "Test User",
          email: "test@example.com",
          password: "password",
          role: "admin",
        },
      },
      res
    );
  } finally {
    User.findOne = previousFindOne;
    User.create = previousCreate;
  }

  assert.equal(res.statusCode, 201);
  assert.equal(createdUser.role, "patient");
  assert.equal(res.body.user.role, "patient");
});

test("Firebase authentication rejects users without a linked database account", async (t) => {
  const middleware = loadFirebaseMiddleware(
    t,
    { uid: "firebase-user-1", email: "user@example.com" },
    null
  );
  const res = createResponse();
  let nextCalled = false;

  await middleware(
    { headers: { authorization: "Bearer valid-firebase-token" } },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("Firebase registration still permits a verified, not-yet-linked account", async (t) => {
  const middleware = loadFirebaseMiddleware(
    t,
    { uid: "firebase-new-user", email: "new@example.com" },
    null
  );
  const req = {
    headers: { authorization: "Bearer valid-firebase-token" },
  };
  const res = createResponse();
  let nextCalled = false;

  await middleware.forRegistration(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.firebaseUser.uid, "firebase-new-user");
  assert.equal(req.user, undefined);
});

test("Firebase authentication sets req.user from the linked database record", async (t) => {
  const middleware = loadFirebaseMiddleware(
    t,
    {
      uid: "firebase-user-2",
      email: "token@example.com",
      role: "admin",
    },
    {
      _id: { toString: () => "database-user-2" },
      name: "Database User",
      email: "database@example.com",
      role: "patient",
      authProvider: "firebase",
    }
  );
  const req = {
    headers: { authorization: "Bearer valid-firebase-token" },
  };
  const res = createResponse();
  let nextCalled = false;

  await middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.user, {
    id: "database-user-2",
    role: "patient",
    name: "Database User",
    email: "database@example.com",
    authProvider: "firebase",
  });
});

test("Firebase authentication rejects a missing token", async (t) => {
  const middleware = loadFirebaseMiddleware(
    t,
    { uid: "firebase-user-3" },
    null
  );
  const res = createResponse();
  let nextCalled = false;

  await middleware({ headers: {} }, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("Firebase authentication rejects invalid ID tokens with 401", async (t) => {
  let databaseLookups = 0;
  const middleware = loadFirebaseMiddleware(
    t,
    null,
    async () => {
      databaseLookups += 1;
      return null;
    },
    Object.assign(new Error("Invalid Firebase token"), {
      code: "auth/invalid-id-token",
    })
  );
  const res = createResponse();
  let nextCalled = false;

  await middleware(
    { headers: { authorization: "Bearer valid-firebase-token" } },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, "auth/invalid-id-token");
  assert.equal(databaseLookups, 0);
  assert.equal(nextCalled, false);
});

test("Firebase authentication rejects expired ID tokens with 401", async (t) => {
  let databaseLookups = 0;
  const middleware = loadFirebaseMiddleware(
    t,
    null,
    async () => {
      databaseLookups += 1;
      return null;
    },
    Object.assign(new Error("Expired Firebase token"), {
      code: "auth/id-token-expired",
    })
  );
  const res = createResponse();
  let nextCalled = false;

  await middleware(
    { headers: { authorization: "Bearer valid-firebase-token" } },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, "auth/id-token-expired");
  assert.equal(databaseLookups, 0);
  assert.equal(nextCalled, false);
});

test("Firebase registration creates a patient through its unlinked-user middleware", async (t) => {
  const jwtSecret = useTestJwtSecret(t, "firebase-registration-test-secret");
  const previousCreate = User.create;
  let createdUser;

  User.create = async (data) => {
    createdUser = { _id: "new-firebase-user", ...data };
    return createdUser;
  };
  t.after(() => {
    User.create = previousCreate;
  });

  const middleware = loadFirebaseMiddleware(
    t,
    {
      uid: "firebase-new-user",
      email: "New.User@example.com",
      email_verified: true,
      name: "Firebase Name",
    },
    async () => null
  );
  const req = {
    headers: { authorization: "Bearer valid-firebase-token" },
    body: { name: "Client Name", role: "admin" },
  };
  const res = createResponse();
  let registrationPromise;

  await middleware.forRegistration(req, res, () => {
    registrationPromise = registerFirebaseUser(req, res);
  });
  await registrationPromise;

  assert.equal(res.statusCode, 201);
  assert.equal(createdUser.name, "Client Name");
  assert.equal(createdUser.email, "new.user@example.com");
  assert.equal(createdUser.firebaseUid, "firebase-new-user");
  assert.equal(createdUser.role, "patient");
  assert.equal(res.body.user.role, "patient");
  assert.equal(jwt.verify(res.body.token, jwtSecret).role, "patient");
});

test("Firebase registration links an existing verified-email account without changing its role", async (t) => {
  const jwtSecret = useTestJwtSecret(t, "firebase-link-test-secret");
  const existingUser = {
    _id: "existing-local-user",
    name: "Existing User",
    email: "existing@example.com",
    password: "existing-password-hash",
    role: "doctor",
    authProvider: "local",
    save: async () => {
      existingUser.saveCount += 1;
    },
    saveCount: 0,
  };
  const middleware = loadFirebaseMiddleware(
    t,
    {
      uid: "firebase-linked-user",
      email: "Existing@example.com",
      email_verified: true,
    },
    async (query) => {
      if (query.firebaseUid) {
        return null;
      }

      if (query.email === "existing@example.com") {
        return existingUser;
      }

      assert.fail(`Unexpected user lookup: ${JSON.stringify(query)}`);
    }
  );
  const req = {
    headers: { authorization: "Bearer valid-firebase-token" },
    body: { role: "admin" },
  };
  const res = createResponse();
  let registrationPromise;

  await middleware.forRegistration(req, res, () => {
    registrationPromise = registerFirebaseUser(req, res);
  });
  await registrationPromise;

  assert.equal(res.statusCode, 200);
  assert.equal(existingUser.saveCount, 1);
  assert.equal(existingUser.firebaseUid, "firebase-linked-user");
  assert.equal(existingUser.role, "doctor");
  assert.equal(res.body.user.id, "existing-local-user");
  assert.equal(res.body.user.role, "doctor");
  assert.equal(jwt.verify(res.body.token, jwtSecret).role, "doctor");
});

test("Firebase login returns the linked user's database role", async (t) => {
  const jwtSecret = useTestJwtSecret(t, "firebase-login-test-secret");
  const linkedUser = {
    _id: "linked-database-user",
    name: "Linked User",
    email: "linked@example.com",
    role: "asha",
    authProvider: "google",
  };
  const middleware = loadFirebaseMiddleware(
    t,
    {
      uid: "firebase-linked-user",
      email: "linked@example.com",
      role: "admin",
    },
    async (query) => {
      assert.deepEqual(query, { firebaseUid: "firebase-linked-user" });
      return linkedUser;
    }
  );
  const req = {
    headers: { authorization: "Bearer valid-firebase-token" },
    body: { role: "admin" },
  };
  const res = createResponse();

  await middleware.forLogin(req, res, () => loginFirebaseUser(req, res));

  assert.equal(req.user.id, "linked-database-user");
  assert.equal(req.user.role, "asha");
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.role, "asha");
  assert.equal(jwt.verify(res.body.token, jwtSecret).role, "asha");
});

test("patient JWTs cannot access doctor- or admin-only routes", () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "auth-security-test-secret";

  try {
    const token = jwt.sign(
      { id: "patient-1", role: "patient" },
      process.env.JWT_SECRET
    );

    for (const role of ["doctor", "admin"]) {
      const req = {
        headers: { authorization: `Bearer ${token}` },
      };
      const res = createResponse();
      let routeCalled = false;

      protect(req, res, () => {
        requireRoles(role)(req, res, () => {
          routeCalled = true;
        });
      });

      assert.equal(res.statusCode, 403);
      assert.equal(routeCalled, false);
    }
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});

test("user roles are required, default to patient, and retain valid ABDM roles", () => {
  const rolePath = User.schema.path("role");
  const user = new User({
    name: "Test User",
    email: "schema-test@example.com",
  });
  const invalidUser = new User({
    name: "Invalid User",
    email: "invalid-role@example.com",
    role: "superadmin",
  });

  assert.equal(rolePath.isRequired, true);
  assert.equal(rolePath.defaultValue, "patient");
  assert.deepEqual(rolePath.enumValues, [
    "patient",
    "doctor",
    "admin",
    "asha",
  ]);
  assert.equal(user.role, "patient");
  assert.ok(invalidUser.validateSync().errors.role);
});

test("JWT authentication rejects a missing token", () => {
  const res = createResponse();
  let nextCalled = false;

  protect({ headers: {} }, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});
