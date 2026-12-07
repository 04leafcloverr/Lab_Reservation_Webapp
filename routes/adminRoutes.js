const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController"); 

// Route to show the HTML page
router.get("/admin/logs", adminController.showLogsPage);

// Route for the frontend fetch() API
router.get("/api/admin/logs", adminController.getAuditLogsAPI);


module.exports = router;