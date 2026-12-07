const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");

const requireAuth = (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    next();
};

router.get("/search-users", requireAuth, userController.searchUsers);
router.get("/user/:id", requireAuth, userController.getUserById); 
router.get("/search-users", userController.searchUsers);
router.get("/user/:id", userController.getUserById);
router.get("/me", userController.getMyProfile);
 
router.put("/update-profile", userController.updateProfile);
router.delete("/me", userController.deleteMyAccount);
router.post("/admin/technician", userController.createTechnician);
router.delete("/admin/user/:id", userController.deleteAnyUser);
 
module.exports = router;
 
