const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
 
router.get("/search-users", userController.searchUsers);
router.get("/user/:id", userController.getUserById);
router.get("/me", userController.getMyProfile);
 
router.put("/update-profile", userController.updateProfile);
router.delete("/me", userController.deleteMyAccount);
router.post("/admin/technician", userController.createTechnician);
router.delete("/admin/user/:id", userController.deleteAnyUser);
 
module.exports = router;
 
