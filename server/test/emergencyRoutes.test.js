const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const Emergency = require("../models/Emergency");
const emergencyRoutes = require("../routes/emergencyRoutes");

function request(port, method, path, token, body) {
  return new Promise((resolve, reject) => {
    const bodyText = body === undefined ? null : JSON.stringify(body);
    const headers = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (bodyText) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(bodyText);
    }

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method,
        path,
        headers,
      },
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

    if (bodyText) {
      req.write(bodyText);
    }

    req.end();
  });
}

test("emergency routes restrict mutations to admins and preserve public reads", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalCreate = Emergency.create;
  const originalFind = Emergency.find;
  const originalFindById = Emergency.findById;
  const originalFindByIdAndUpdate = Emergency.findByIdAndUpdate;
  const calls = {
    create: 0,
    find: 0,
    findById: 0,
    update: 0,
    delete: 0,
  };
  const directoryContact = {
    _id: "directory-contact-1",
    serviceName: "City Hospital",
    phoneNumber: "555-0100",
  };

  process.env.JWT_SECRET = "emergency-routes-test-secret";
  Emergency.create = async (data) => {
    calls.create += 1;
    return { _id: "new-contact", ...data };
  };
  Emergency.find = () => {
    calls.find += 1;
    return {
      sort: async () => [directoryContact],
    };
  };
  Emergency.findById = async (id) => {
    calls.findById += 1;
    return {
      ...directoryContact,
      _id: id,
      deleteOne: async () => {
        calls.delete += 1;
      },
    };
  };
  Emergency.findByIdAndUpdate = async (id, data) => {
    calls.update += 1;
    return { ...directoryContact, _id: id, ...data };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/emergency", emergencyRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    Emergency.create = originalCreate;
    Emergency.find = originalFind;
    Emergency.findById = originalFindById;
    Emergency.findByIdAndUpdate = originalFindByIdAndUpdate;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const tokenFor = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET);
  const adminToken = tokenFor("admin-1", "admin");
  const createBody = {
    serviceName: "City Hospital",
    phoneNumber: "555-0100",
    type: "Hospital",
  };
  const mutations = [
    ["POST", "/api/emergency/add", createBody],
    ["PUT", "/api/emergency/directory-contact-1", { serviceName: "Updated" }],
    ["DELETE", "/api/emergency/directory-contact-1"],
  ];

  for (const [method, path, body] of mutations) {
    const unauthenticated = await request(port, method, path, null, body);
    assert.equal(unauthenticated.status, 401, `${method} ${path}`);

    for (const role of ["patient", "doctor", "asha"]) {
      const response = await request(
        port,
        method,
        path,
        tokenFor(`${role}-1`, role),
        body
      );
      assert.equal(response.status, 403, `${role} ${method} ${path}`);
    }
  }

  assert.deepEqual(calls, {
    create: 0,
    find: 0,
    findById: 0,
    update: 0,
    delete: 0,
  });

  assert.equal(
    (await request(port, "POST", "/api/emergency/add", adminToken, createBody))
      .status,
    201
  );
  assert.equal(
    (
      await request(
        port,
        "PUT",
        "/api/emergency/directory-contact-1",
        adminToken,
        { serviceName: "Updated City Hospital" }
      )
    ).status,
    200
  );
  assert.equal(
    (
      await request(
        port,
        "DELETE",
        "/api/emergency/directory-contact-1",
        adminToken
      )
    ).status,
    200
  );
  assert.equal(calls.create, 1);
  assert.equal(calls.update, 1);
  assert.equal(calls.delete, 1);

  const publicList = await request(port, "GET", "/api/emergency");
  assert.equal(publicList.status, 200);
  assert.equal(publicList.body.count, 1);
  const publicRecord = await request(
    port,
    "GET",
    "/api/emergency/directory-contact-1"
  );
  assert.equal(publicRecord.status, 200);
  assert.equal(calls.find, 1);
  assert.equal(calls.findById, 3);
});
