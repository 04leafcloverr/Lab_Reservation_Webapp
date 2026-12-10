const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

router.get("/", authController.showLogin);
router.get("/login", authController.showLogin);
router.post("/login", v.validate("body", {idNumber:v.studentId,password:v.password,rememberMe:v.optional(x=>[true,false,"true","false","on","1"].includes(x))}), authController.login);
router.get("/signup", authController.showSignup);
router.post("/signup", v.validate("body", {...v.identity,password:v.strong,confirmPassword:v.password,middleName:v.optional(v.text(0,100)),courseCode:v.text(1,50),resetQuestion:v.text(1,200),resetAnswer:v.text(1,72)}), authController.signup);
router.get("/logout", requireAuth, authController.logout);
router.get("/change-password", requireAuth, authController.showChangePasswordPage);

router.post("/change-password", requireAuth, (req, res, next) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    const showError = (message) => {
        return res.status(400).render("auth/QuickLab_ChangePassword", {
            sessionUser: req.session.user,
            error: message
        });
    };

    if (!v.password(currentPassword)) {
        return showError("Please enter a valid current password.");
    }

    if (!v.strong(newPassword)) {
        return showError(
            "Password must be at least 8 characters, include an uppercase letter, a lowercase letter, and a number."
        );
    }

    if (!v.password(confirmPassword)) {
        return showError("Please confirm your new password.");
    }

    if (newPassword !== confirmPassword) {
        return showError("New passwords do not match.");
    }

    next();
}, authController.changePassword);

router.get("/forgot-password", authController.showForgotPassword);
router.post("/forgot-password", v.validate("body", {idNumber:v.studentId}), authController.verifySecurityQuestion);
router.get("/reset-password/:id", v.validate("params", {id:v.id}), authController.showResetPassword);
router.post("/reset-password/:id", v.validate("params", {id:v.id}), v.validate("body", {answer:v.text(1,72),newPassword:v.strong,confirmPassword:v.password}), authController.resetPassword);

module.exports = router;
