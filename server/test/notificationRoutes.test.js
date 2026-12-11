const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Notification = require("../models/Notification");
const User = require("../models/User");
const notificationRoutes = require("../routes/notificationRoutes");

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

function tokenFor(id, role) {
  return jwt.sign({ id: String(id), role }, process.env.JWT_SECRET);
}

test(
  "notification API returns only the logged-in user's notifications and supports mark read",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-jwt-secret-for-notifications";
    const mongoServer = await MongoMemoryServer.create();
    let server;

    t.after(async () => {
      if (server) {
        await new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      }
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
      await mongoServer.stop();
      if (previousSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = previousSecret;
      }
    });

    await mongoose.connect(mongoServer.getUri(), {
      dbName: "swasthgram_notifications_test",
    });
    await Promise.all([Notification.init(), User.init()]);

    const [userA, userB] = await User.create([
      {
        name: "User A",
        email: "user-a@example.test",
        role: "patient",
      },
      {
        name: "User B",
        email: "user-b@example.test",
        role: "patient",
      },
    ]);

    const [first, second, third] = await Notification.create([
      {
        user: userA._id,
        type: "appointment_booked",
        title: "Appointment booked",
        body: "Your appointment is booked for 2026-12-20 at 10:00.",
      },
      {
        user: userA._id,
        type: "prescription",
        title: "New prescription",
        body: "A new prescription was issued for you.",
      },
      {
        user: userB._id,
        type: "appointment_booked",
        title: "Appointment booked",
        body: "Your appointment is booked for 2026-12-21 at 11:00.",
      },
    ]);

    const app = express();
    app.use(express.json());
    app.use("/api/notifications", notificationRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const port = server.address().port;

    const tokenA = tokenFor(userA._id, "patient");
    const tokenB = tokenFor(userB._id, "patient");

    // Unauthenticated requests are rejected.
    const unauthenticated = await request(
      port,
      "GET",
      "/api/notifications"
    );
    assert.equal(unauthenticated.status, 401);
    assert.equal(unauthenticated.body.success, false);

    // The list returns only the logged-in user's own notifications.
    const list = await request(port, "GET", "/api/notifications", tokenA);
    assert.equal(list.status, 200);
    assert.equal(list.body.success, true);
    assert.equal(list.body.total, 2);
    assert.equal(list.body.unreadCount, 2);
    assert.equal(list.body.notifications.length, 2);
    assert.ok(
      list.body.notifications.every(
        (item) => String(item.user) === String(userA._id)
      )
    );

    // Pagination limits the page while the total stays the same.
    const page = await request(
      port,
      "GET",
      "/api/notifications?limit=1",
      tokenA
    );
    assert.equal(page.status, 200);
    assert.equal(page.body.notifications.length, 1);
    assert.equal(page.body.total, 2);

    // Marking one notification as read only works for its owner.
    const otherUserRead = await request(
      port,
      "PATCH",
      `/api/notifications/${first._id}/read`,
      tokenB,
      {}
    );
    assert.equal(otherUserRead.status, 404);

    const markOne = await request(
      port,
      "PATCH",
      `/api/notifications/${first._id}/read`,
      tokenA,
      {}
    );
    assert.equal(markOne.status, 200);
    assert.equal(markOne.body.notification.read, true);

    const afterOneRead = await request(
      port,
      "GET",
      "/api/notifications",
      tokenA
    );
    assert.equal(afterOneRead.body.unreadCount, 1);

    // An invalid id is a bad request, not a server error.
    const invalidId = await request(
      port,
      "PATCH",
      "/api/notifications/not-an-id/read",
      tokenA,
      {}
    );
    assert.equal(invalidId.status, 400);

    // Mark-all-read clears only the caller's own unread notifications.
    const markAll = await request(
      port,
      "PATCH",
      "/api/notifications/read-all",
      tokenA,
      {}
    );
    assert.equal(markAll.status, 200);
    assert.equal(markAll.body.modifiedCount, 1);

    const afterMarkAll = await request(
      port,
      "GET",
      "/api/notifications",
      tokenA
    );
    assert.equal(afterMarkAll.body.unreadCount, 0);

    const otherUserList = await request(
      port,
      "GET",
      "/api/notifications",
      tokenB
    );
    assert.equal(otherUserList.body.total, 1);
    assert.equal(otherUserList.body.unreadCount, 1);
    // The other user's notification was untouched by user A's mark-all-read.
    assert.equal(String(third.user), String(userB._id));
    assert.equal(third.read, false);
  }
);
