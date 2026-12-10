const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User.js");
const RevokedToken = require("../models/RevokedToken.js");

const hashJti = (jti) => {
  return crypto.createHash("sha256").update(jti).digest("hex");
};

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check Authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized, no token",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Not authorized, no token",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.jti) {
      return res.status(401).json({
        message: "Token invalid",
      });
    }

    const revokedToken = await RevokedToken.findOne({
      jtiHash: hashJti(decoded.jti),
    }).lean();

    if (revokedToken) {
      return res.status(401).json({
        message: "Token invalid",
      });
    }

    // Find user
    const user = await User.findById(decoded.id).select("-password").lean();

    // JWT is valid but user doesn't exist anymore
    if (!user) {
      return res.status(401).json({
        message: "User no longer exists",
      });
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (err) {
    console.error("JWT error:", err.message);

    return res.status(401).json({
      message: "Token invalid",
    });
  }
};
module.exports = protect;