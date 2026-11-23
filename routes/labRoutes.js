const express = require("express");
const router = express.Router();
const labController = require("../controllers/labController");

router.get("/lab1", labController.getLab1);
router.get("/lab2", labController.getLab2);
router.get("/lab3", labController.getLab3);
router.get("/adminLab1", labController.getAdminLab1);
router.get("/adminLab2", labController.getAdminLab2);
router.get("/adminLab3", labController.getAdminLab3);

module.exports = router;
