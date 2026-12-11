const express = require("express");
const router = express.Router();
const mainController = require("../controllers/mainController");
const { requireAuth, requireManager, requireAdmin } = require("../middleware/auth");

router.get("/mainmenu", requireAuth, mainController.showMainMenu);
router.get("/adminMainmenu", requireAdmin, mainController.showAdminMainMenu); // Changed from requireAuth
router.get("/managerMainMenu", requireManager, mainController.showManagerMainMenu); // Changed from requireAuth
router.get("/manager/reservations", requireManager, mainController.showManagerReservations); // Changed from requireAuth
router.get("/manager/manage-students", requireManager, mainController.showManageStudents);

module.exports = router;