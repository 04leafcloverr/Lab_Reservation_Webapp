const {requireAuth,requireAdmin,requireManager,reauthenticate} = require("../middleware/auth");
const v = require("../middleware/validation");
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");



router.get("/search-users", requireAuth, v.validate("query", {q:v.optional(v.text(0,100,/^[\p{L}\p{N} @._-]*$/u))}), userController.searchUsers);
router.get("/user/:id", requireAuth, v.validate("params", {id:v.id}), userController.getUserById);
router.get("/me", requireAuth, userController.getMyProfile);
 
router.put("/update-profile", requireAuth, v.validate("body", {...v.profile}), userController.updateProfile);
router.delete("/me", requireAuth, reauthenticate(), userController.deleteMyAccount);
router.post("/admin/technician", requireAdmin, v.validate("body", {...v.identity,password:v.strong,course:v.name}), reauthenticate(), userController.createTechnician);
router.delete("/admin/user/:id", requireManager, v.validate("params", {id:v.id}), reauthenticate(), userController.deleteAnyUser);
 
module.exports = router;
 
