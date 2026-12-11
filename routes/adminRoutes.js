const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");

// Route to show the HTML page
router.get("/admin/logs", requireAdmin, adminController.showLogsPage);

// Route for the frontend fetch() API
router.get("/api/admin/logs", requireAdmin, adminController.getAuditLogsAPI);

// Manage Users page (your addition)
router.get("/admin/manage-users", requireAdmin, adminController.showManageUsers);

router.patch(
    "/api/admin/users/:id",
    requireAdmin,
    v.validate("params", { id: v.id }),
    v.validate("body", {
        firstName: v.name,
        lastName: v.name,
        email: v.email,
        college: v.name
    }),
    reauthenticate(),
    adminController.updateUserAccount
);

module.exports = router;