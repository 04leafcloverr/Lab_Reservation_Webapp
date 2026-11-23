const express = require("express");
const router = express.Router();
const mainController = require("../controllers/mainController");

router.get("/mainmenu", mainController.showMainMenu);
router.get("/adminMainmenu", mainController.showAdminMainMenu);

module.exports = router;