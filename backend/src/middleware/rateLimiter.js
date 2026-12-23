const { rateLimit } = require("express-rate-limit");
const slowDown = require("express-slow-down");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 7,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only failed attempts count
  message: { message: "Too many attempts, try again later." },
});

const loginSlowDown = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 3,
  delayMs: (hits) => hits * 300, // progressive delay
});

module.exports = {
  loginLimiter,
  loginSlowDown,
};
