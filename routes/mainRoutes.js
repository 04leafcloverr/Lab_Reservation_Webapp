const express = require("express");
const router = express.Router();
const mainController = require("../controllers/mainController");
const { requireAuth, requireManager } = require("../middleware/auth");

router.get("/mainmenu", requireAuth, mainController.showMainMenu);
router.get("/adminMainmenu", requireAuth, mainController.showAdminMainMenu);
router.get("/managerMainMenu", requireAuth, mainController.showManagerMainMenu);
router.get("/manager/reservations", requireAuth, mainController.showManagerReservations);
router.get("/manager/manage-students", requireManager, mainController.showManageStudents);

module.exports = router;