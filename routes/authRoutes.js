const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

router.get("/", authController.showLogin);
router.get("/login", authController.showLogin);
router.post("/login", authController.login);
router.get("/signup", authController.showSignup);
router.post("/signup", authController.signup);
router.get("/logout", authController.logout);
router.get("/change-password", authController.showChangePasswordPage);
router.post("/change-password", authController.changePassword);
router.get("/forgot-password", authController.showForgotPassword);
router.post("/forgot-password", authController.verifySecurityQuestion);
router.get("/reset-password/:id", authController.showResetPassword);
router.post("/reset-password/:id", authController.resetPassword);

module.exports = router;
