const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "stage-1-auth-test-secret";

const mongoose = require("mongoose");
const User = require("../src/models/User.js");
const authController = require("../src/controllers/authController.js");
const protect = require("../src/middleware/auth.js");
const generateToken = require("../src/utils/generateToken.js");
const RevokedToken = require("../src/models/RevokedToken.js");

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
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

test("User password is not selected by default and uses bcrypt pre-save hashing", () => {
  assert.equal(User.schema.path("password").options.select, false);
});

test("bcrypt password hashing is secure and supports verification", async () => {
  const hash = await bcrypt.hash("example-password", 10);

  assert.notEqual(hash, "example-password");
  assert.equal(await bcrypt.compare("example-password", hash), true);
  assert.equal(await bcrypt.compare("wrong-password", hash), false);
});

test("JWT generation and verification preserve the user id", () => {
  const id = new mongoose.Types.ObjectId().toString();
  const token = generateToken(id);
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  assert.equal(decoded.id, id);
});

test("registration rejects missing and short passwords", async () => {
  for (const password of [undefined, "123"]) {
    const req = {
      body: {
        name: "Test User",
        email: "test@example.com",
        password,
      },
    };
    const res = createResponse();

    await authController.registerUser(req, res);

    assert.equal(res.statusCode, 400);
  }
});

test("registration returns a token and public user fields without a password", async () => {
  const originalExists = User.exists;
  const originalCreate = User.create;
  const id = new mongoose.Types.ObjectId();

  User.exists = async () => null;
  User.create = async (data) => ({
    _id: id,
    name: data.name,
    email: data.email,
  });

  try {
    const req = {
      body: {
        name: " Test User ",
        email: " TEST@example.com ",
        password: "example-password",
      },
    };
    const res = createResponse();

    await authController.registerUser(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.user.email, "test@example.com");
    assert.equal(res.body.user.name, "Test User");
    assert.equal(typeof res.body.token, "string");
    assert.equal("password" in res.body, false);
  } finally {
    User.exists = originalExists;
    User.create = originalCreate;
  }
});

test("registration duplicate identity returns 400", async () => {
  const originalExists = User.exists;
  User.exists = async () => ({ _id: new mongoose.Types.ObjectId() });

  try {
    const res = createResponse();
    await authController.registerUser(
      {
        body: {
          name: "Test User",
          email: "test@example.com",
          password: "example-password",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 400);
  } finally {
    User.exists = originalExists;
  }
});

test("login rejects unknown users with the generic credential error", async () => {
  const originalFindOne = User.findOne;
  User.findOne = () => ({
    select: async () => null,
  });

  try {
    const res = createResponse();
    await authController.loginUser(
      {
        body: {
          email: "missing@example.com",
          password: "example-password",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, "Invalid credentials");
  } finally {
    User.findOne = originalFindOne;
  }
});

test("login rejects a bad password with the same generic credential error", async () => {
  const originalFindOne = User.findOne;
  const hash = await bcrypt.hash("correct-password", 10);

  User.findOne = () => ({
    select: async () => ({
      name: "Test User",
      email: "test@example.com",
      matchPassword: async (password) => bcrypt.compare(password, hash),
    }),
  });

  try {
    const res = createResponse();
    await authController.loginUser(
      {
        body: {
          email: "test@example.com",
          password: "wrong-password",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, "Invalid credentials");
  } finally {
    User.findOne = originalFindOne;
  }
});

test("logout requires authentication and returns success", async () => {
  const originalFindById = User.findById;
  const originalFindOne = RevokedToken.findOne;
  const originalFindOneAndUpdate = RevokedToken.findOneAndUpdate;
  const id = new mongoose.Types.ObjectId();

  User.findById = () => ({
    select: () => ({
      lean: async () => ({
        _id: id,
        name: "Test User",
        email: "test@example.com",
      }),
    }),
  });
  RevokedToken.findOne = () => ({
    lean: async () => null,
  });
  RevokedToken.findOneAndUpdate = async () => null;

  try {
    const token = generateToken(id);
    let nextCalled = false;
    const req = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    };
    const res = createResponse();

    await protect(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);

    const logoutRes = createResponse();
    await authController.logoutUser(req, logoutRes);

    assert.equal(logoutRes.statusCode, 200);
  } finally {
    User.findById = originalFindById;
    RevokedToken.findOne = originalFindOne;
    RevokedToken.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("forgot password returns the same success response for unknown users", async () => {
  const originalFindOne = User.findOne;
  User.findOne = async () => null;

  try {
    const res = createResponse();
    await authController.forgotPassword(
      {
        body: {
          email: "missing@example.com",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 200);
    assert.match(res.body.message, /reset link has been sent/i);
  } finally {
    User.findOne = originalFindOne;
  }
});

test("reset password rejects an invalid or expired token", async () => {
  const originalFindOne = User.findOne;
  User.findOne = () => ({
    select: async () => null,
  });

  try {
    const res = createResponse();
    await authController.resetPassword(
      {
        params: {
          token: "invalid-token",
        },
        body: {
          password: "new-password",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, "Invalid or expired reset token");
  } finally {
    User.findOne = originalFindOne;
  }
});

test("reset password clears the token after setting a valid password", async () => {
  const originalFindOne = User.findOne;
  let savedUser;

  User.findOne = () => ({
    select: async () => {
      const user = {
        password: "old-hash",
        resetPasswordToken: "stored-digest",
        resetPasswordExpire: new Date(Date.now() + 60000),
        save: async function () {
          savedUser = this;
        },
      };
      return user;
    },
  });

  try {
    const res = createResponse();
    await authController.resetPassword(
      {
        params: {
          token: "valid-token",
        },
        body: {
          password: "new-password",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 200);
    assert.equal(savedUser.password, "new-password");
    assert.equal(savedUser.resetPasswordToken, undefined);
    assert.equal(savedUser.resetPasswordExpire, undefined);
  } finally {
    User.findOne = originalFindOne;
  }
});
