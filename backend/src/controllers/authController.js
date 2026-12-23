const crypto = require("crypto");
const User = require("../models/User.js");
const bcrypt = require("bcrypt");
const generateToken = require("../utils/generateToken.js");
const sendEmail = require("../utils/sendEmail.js");
const RevokedToken = require("../models/RevokedToken.js");
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(process.env.OAUTH_CLIENTID);
// ===============================
// REGISTER
// ===============================
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();

    if (!normalizedName) {
      return res.status(400).json({
        message: "Name is required",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "A valid email address is required",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    // Check existing user
    const userExists = await User.exists({
      email: normalizedEmail,
    });

    if (userExists) {
      return res.status(400).json({
        message: "User already exists with this email",
      });
    }

    // User model pre-save hook handles bcrypt hashing
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlyBudget: user.monthlyBudget || 0,
      },
    });
  } catch (err) {
    // Handle duplicate email race condition
    if (err.code === 11000) {
      return res.status(400).json({
        message: "Email already registered",
      });
    }

    console.error("Register error:", err);

    return res.status(500).json({
      message: "Server error",
    });
  }
};
// ===============================
// LOGIN
// ===============================
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Only retrieve fields required for authentication
    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    // bcrypt comparison
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const token = generateToken(user._id);

    return res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlyBudget: user.monthlyBudget || 0,
      },
    });
  } catch (err) {
    console.error("Login error:", err);

    return res.status(500).json({
      message: "Server error",
    });
  }
};
// ===============================
// GOOGLE AUTH LOGIN
// ===============================

const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: "Google credential is required" });
    }

    // Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.OAUTH_CLIENTID,
    });

    const payload = ticket.getPayload();

    const { sub: googleId, email, email_verified, name } = payload;

    if (!email || !email_verified || !googleId) {
      return res.status(401).json({ message: "Google account verification failed" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find user by Google ID first
    let user = await User.findOne({ googleId });

    if (!user) {
      // Check whether an account with this email already exists
      user = await User.findOne({ email: normalizedEmail });

      if (user) {
        // Prevent linking a different Google account
        if (user.googleId && user.googleId !== googleId) {
          return res.status(409).json({
            message: "This email is linked to another Google account",
          });
        }

        // Link Google to the existing account
        user.googleId = googleId;
        await user.save();
      } else {
        // Create a new Google-only account
        user = await User.create({
          name: name || normalizedEmail.split("@")[0],
          email: normalizedEmail,
          googleId,
        });
      }
    }

    // Generate Finflow JWT
    const token = generateToken(user._id);

    return res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlyBudget: user.monthlyBudget || 0,
      },
    });
  } catch (err) {
    console.error("Google login error:", err);
    return res.status(401).json({
      message: "Google authentication failed",
    });
  }
};

// ===============================
// LOGOUT
// ===============================
const logoutUser = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
      return res.status(401).json({
        message: "Not authorized, no token",
      });
    }

    const decoded = require("jsonwebtoken").verify(
      token,
      process.env.JWT_SECRET,
    );

    if (!decoded.jti || !decoded.exp) {
      return res.status(401).json({
        message: "Token invalid",
      });
    }

    await RevokedToken.findOneAndUpdate(
      {
        jtiHash: crypto.createHash("sha256").update(decoded.jti).digest("hex"),
      },
      {
        jtiHash: crypto.createHash("sha256").update(decoded.jti).digest("hex"),
        expiresAt: new Date(decoded.exp * 1000),
      },
      { upsert: true, setDefaultsOnInsert: true },
    );

    return res.json({
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(401).json({
      message: "Token invalid",
    });
  }
};
// ===============================
// GET CURRENT USER
// ===============================
const getCurrentUser = async (req, res) => {
  return res.json({
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      monthlyBudget: req.user.monthlyBudget || 0,
    },
  });
};
// ===============================
// HASH TOKEN
// ===============================
const hashResetToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};
// ===============================
// FORGOT PASSWORD
// ===============================
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "A valid email address is required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });


    if (!user) {
      return res.json({
        message:
          "If an account exists for that email, a reset link has been sent",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = hashResetToken(resetToken);
    user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your Finflow password",
        text: `Reset your password using this link: ${resetUrl}`,
        html: `<p>Reset your Finflow password using this link:</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 15 minutes.</p>`,
      });
    } catch (error) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      console.error("Reset email error:", error.message);
      return res.status(500).json({
        message: "Unable to send reset email",
      });
    }

    return res.json({
      message:
        "If an account exists for that email, a reset link has been sent",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      message: "Server error",
    });
  }
};
// ===============================
// RESET PASSWORD
// ===============================
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (typeof token !== "string" || !token) {
      return res.status(400).json({
        message: "Reset token is required",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    const user = await User.findOne({
      resetPasswordToken: hashResetToken(token),
      resetPasswordExpire: { $gt: new Date() },
    }).select("+password");

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired reset token",
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return res.json({
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      message: "Server error",
    });
  }
};
// ===============================
// CHANGE PASSWORD
// ===============================
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Both passwords required",
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must be at least 6 characters",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    // Pre-save hook will hash it
    user.password = newPassword;

    await user.save();

    return res.json({
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Change password error:", err);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

// ===============================
// UPDATE PROFILE
// ===============================
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const oldName = user.name;

    user.name = req.body.name?.trim() || user.name;

    await user.save();

    return res.json({
      message: "Profile updated successfully",
      oldName,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Update profile error:", err);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
    googleLogin,
  logoutUser,
  getCurrentUser,
  forgotPassword,
  resetPassword,
  hashResetToken,
  changePassword,
  updateProfile,
};
