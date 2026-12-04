const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController"); // Adjust path

// route to show the HTML page of system log
router.get("/admin/logs", adminController.showLogsPage);

// Route for the frontend fetch() API for the data of system log
router.get("/api/admin/logs", adminController.getAuditLogsAPI);


module.exports = router;
