const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const express = require("express");
const router = express.Router();
const mainController = require("../controllers/mainController");


router.get("/mainmenu", requireAuth, mainController.showMainMenu);
router.get("/adminMainmenu", requireAdmin, mainController.showAdminMainMenu);
router.get("/manager/reservations", requireManager, mainController.showManagerReservations);

module.exports = router;
