const express = require("express");
const router = express.Router();
const labController = require("../controllers/labController");
const { requireAuth, requireAdmin, requireManager } = require("../middleware/auth");

// Student Labs
router.get("/lab1", requireAuth, labController.getLab1);
router.get("/lab2", requireAuth, labController.getLab2);
router.get("/lab3", requireAuth, labController.getLab3);

// Admin Labs
router.get("/adminLab1", requireAdmin, labController.getAdminLab1);
router.get("/adminLab2", requireAdmin, labController.getAdminLab2);
router.get("/adminLab3", requireAdmin, labController.getAdminLab3);

// Manager Labs (Pointing to the new Manager controllers)
router.get("/managerLab1", requireManager, labController.getManagerLab1);
router.get("/managerLab2", requireManager, labController.getManagerLab2);
router.get("/managerLab3", requireManager, labController.getManagerLab3);

module.exports = router;