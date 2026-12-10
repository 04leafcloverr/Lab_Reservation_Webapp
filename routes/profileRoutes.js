const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const express = require("express");
const router = express.Router();
const profileController = require("../controllers/profileController");

router.get("/profile", requireAuth, profileController.showProfile);
router.get("/adminProfile", requireAdmin, profileController.showAdminProfile);
router.get("/managerProfile", requireManager, profileController.showManagerProfile);
router.post("/profile/update", requireAuth, v.validate("body", {courseCode:v.optional(v.text(0,50)),description:v.optional(v.text(0,1000))}), profileController.updateProfile);
router.post("/profile/toggleHidden", requireAuth, profileController.toggleHidden);
router.post("/profile/toggleDarkMode", requireAuth, profileController.toggleDarkMode);
router.post("/profile/delete", requireAuth, v.validate("body", {password:v.password}), reauthenticate("password"), profileController.deleteAccount);

module.exports = router;
