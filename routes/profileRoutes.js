const express = require("express");
const router = express.Router();
const profileController = require("../controllers/profileController");

router.get("/profile", profileController.showProfile);
router.get("/adminProfile", profileController.showAdminProfile);
router.get("/managerProfile", profileController.showManagerProfile)
router.post("/profile/update", profileController.updateProfile);
router.post("/profile/toggleHidden", profileController.toggleHidden);
router.post("/profile/toggleDarkMode", profileController.toggleDarkMode);
router.post("/profile/delete", profileController.deleteAccount);

module.exports = router;
