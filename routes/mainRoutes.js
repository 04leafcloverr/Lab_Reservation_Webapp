const express = require("express");
const router = express.Router();
const mainController = require("../controllers/mainController");
const { requireManager } = require("../middleware/auth");

router.get("/mainmenu", mainController.showMainMenu);
router.get("/adminMainmenu", mainController.showAdminMainMenu);
router.get("/manager/reservations", requireManager, mainController.showManagerReservations);

module.exports = router;