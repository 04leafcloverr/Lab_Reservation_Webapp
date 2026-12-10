const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const express = require("express");
const router = express.Router();
const labController = require("../controllers/labController");

router.get("/lab1", requireAuth, labController.getLab1);
router.get("/lab2", requireAuth, labController.getLab2);
router.get("/lab3", requireAuth, labController.getLab3);
router.get("/adminLab1", requireAdmin, labController.getAdminLab1);
router.get("/adminLab2", requireAdmin, labController.getAdminLab2);
router.get("/adminLab3", requireAdmin, labController.getAdminLab3);

module.exports = router;
