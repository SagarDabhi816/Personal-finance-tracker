const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController.js");
const protect = require("../middleware/auth.js");

router.post("/register", authController.registerUser);
router.post("/login", authController.loginUser);
router.post("/google", authController.googleLogin);
router.post("/logout", protect, authController.logoutUser);
router.get("/me", protect, authController.getCurrentUser);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password/:token", authController.resetPassword);
router.put("/update-profile", protect, authController.updateProfile);
router.put("/change-password", protect, authController.changePassword);

module.exports = router;
