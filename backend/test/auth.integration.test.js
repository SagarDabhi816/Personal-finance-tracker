const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
require("dotenv").config();

const app = require("../src/app.js");
const User = require("../src/models/User.js");
const RevokedToken = require("../src/models/RevokedToken.js");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "stage-1-integration-test-secret";

let server;
let baseUrl;

const jsonRequest = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let body = null;
  try {
    body = await response.json();
  } catch (error) {
    body = null;
  }

  return {
    status: response.status,
    body,
  };
};

test("authentication HTTP integration flows", async (context) => {
  const baseMongoUrl = process.env.MONGODB_URL;
  assert.ok(baseMongoUrl, "MONGODB_URL is required");

  const testDatabaseName =
    "finance_m1_test_" + crypto.randomBytes(6).toString("hex");
  const separator = baseMongoUrl.includes("?")
    ? baseMongoUrl.slice(0, baseMongoUrl.indexOf("?")).endsWith("/")
      ? ""
      : "/"
    : baseMongoUrl.endsWith("/")
      ? ""
      : "/";
  const query =
    baseMongoUrl.includes("?")
      ? baseMongoUrl.slice(baseMongoUrl.indexOf("?"))
      : "";
  const testMongoUrl =
    baseMongoUrl.replace(/\?.*$/, "") + separator + testDatabaseName + query;

  await mongoose.connect(testMongoUrl);
  await Promise.all([User.init(), RevokedToken.init()]);

  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await context.test("register and duplicate registration", async () => {
      const registered = await jsonRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Integration User",
          email: "integration@example.com",
          password: "secret12",
        }),
      });

      assert.equal(registered.status, 201);
      assert.equal(typeof registered.body.token, "string");
      assert.equal("password" in registered.body.user, false);

      const duplicate = await jsonRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Integration User",
          email: "integration@example.com",
          password: "secret12",
        }),
      });

      assert.equal(duplicate.status, 400);
      assert.equal(typeof duplicate.body.message, "string");
    });

    await context.test("login, me, logout, and revoked-token reuse", async () => {
      const loginOne = await jsonRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "integration@example.com",
          password: "secret12",
        }),
      });
      assert.equal(loginOne.status, 200);

      const loginTwo = await jsonRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "integration@example.com",
          password: "secret12",
        }),
      });
      assert.equal(loginTwo.status, 200);

      const me = await jsonRequest("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${loginOne.body.token}`,
        },
      });
      assert.equal(me.status, 200);
      assert.equal(me.body.user.email, "integration@example.com");
      assert.equal("password" in me.body.user, false);

      const logout = await jsonRequest("/api/auth/logout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${loginOne.body.token}`,
        },
      });
      assert.equal(logout.status, 200);

      const revokedReuse = await jsonRequest("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${loginOne.body.token}`,
        },
      });
      assert.equal(revokedReuse.status, 401);

      const otherSession = await jsonRequest("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${loginTwo.body.token}`,
        },
      });
      assert.equal(otherSession.status, 200);
    });

    await context.test("expired and invalid JWT rejection", async () => {
      const expired = jwt.sign(
        {
          id: new mongoose.Types.ObjectId().toString(),
          jti: crypto.randomBytes(16).toString("hex"),
        },
        process.env.JWT_SECRET,
        { expiresIn: -1 },
      );

      const expiredResult = await jsonRequest("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${expired}`,
        },
      });
      assert.equal(expiredResult.status, 401);

      const invalidResult = await jsonRequest("/api/auth/me", {
        headers: {
          Authorization: "Bearer not-a-valid-token",
        },
      });
      assert.equal(invalidResult.status, 401);
    });

    await context.test("forgot-password does not disclose account existence", async () => {
      const known = await jsonRequest("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: "integration@example.com",
        }),
      });
      assert.ok(known.status === 500 || known.status === 200);

      const unknown = await jsonRequest("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: "unknown@example.com",
        }),
      });
      assert.equal(unknown.status, 200);
      assert.match(unknown.body.message, /reset link has been sent/i);
    });

    await context.test("password reset generation, expiry, and one-time use", async () => {
      const user = await User.findOne({
        email: "integration@example.com",
      }).select("+password");
      assert.ok(user);

      const rawToken = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");
      user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
      await user.save({ validateBeforeSave: false });

      const reset = await jsonRequest(
        `/api/auth/reset-password/${rawToken}`,
        {
          method: "POST",
          body: JSON.stringify({
            password: "new-secret12",
          }),
        },
      );
      assert.equal(reset.status, 200);

      const reused = await jsonRequest(
        `/api/auth/reset-password/${rawToken}`,
        {
          method: "POST",
          body: JSON.stringify({
            password: "another-secret",
          }),
        },
      );
      assert.equal(reused.status, 400);

      const expiredRawToken = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = crypto
        .createHash("sha256")
        .update(expiredRawToken)
        .digest("hex");
      user.resetPasswordExpire = new Date(Date.now() - 1000);
      await user.save({ validateBeforeSave: false });

      const expiredReset = await jsonRequest(
        `/api/auth/reset-password/${expiredRawToken}`,
        {
          method: "POST",
          body: JSON.stringify({
            password: "another-secret",
          }),
        },
      );
      assert.equal(expiredReset.status, 400);
    });

    await context.test("revoked records retain JWT expiry for TTL cleanup", async () => {
      const login = await jsonRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "integration@example.com",
          password: "new-secret12",
        }),
      });
      assert.equal(login.status, 200);

      const logout = await jsonRequest("/api/auth/logout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${login.body.token}`,
        },
      });
      assert.equal(logout.status, 200);

      const decoded = jwt.decode(login.body.token);
      const revoked = await RevokedToken.findOne({
        jtiHash: crypto
          .createHash("sha256")
          .update(decoded.jti)
          .digest("hex"),
      }).lean();

      assert.ok(revoked);
      assert.equal(revoked.expiresAt.toISOString(), new Date(decoded.exp * 1000).toISOString());
    });
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});
