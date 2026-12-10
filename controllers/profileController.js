const User = require("../models/User");
const Reservation = require("../models/Reservation");
const bcrypt = require("bcrypt"); 
const logActivity = require("../utils/auditLogger"); 

exports.showProfile = async (req, res) => {
    if (!req.session.user) return res.redirect("/login");

    // Redirect Managers to their own profile page
    if (req.session.user.role === 'Manager') {
        return res.redirect("/managerProfile");
    }

    try {
        const user = await User.findById(req.session.user._id);
        const reservations = await Reservation.find({
            user: user._id,
            status: "confirmed"
        }).sort({ date: 1, startTime: 1 });

        res.render("profile/QuickLab_ProfileView", {
            user,
            reservations,
            fullName: user.fullName,
            initials: user.initials
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.showAdminProfile = async (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) return res.redirect("/login");
    try {
        const user = await User.findById(req.session.user._id);
        res.render("profile/Admin_ProfileView", {
            user,
            fullName: user.fullName,
            initials: user.initials
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.showManagerProfile = async (req, res) => {
    // Security check: Ensure they are logged in and are a Manager
    if (!req.session.user || req.session.user.role !== 'Manager') {
        return res.redirect("/login");
    }

    try {
        const user = await User.findById(req.session.user._id);
        
        res.render("profile/Manager_ProfileView", {
            user,
            fullName: user.fullName,
            initials: user.initials
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.updateProfile = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const { courseCode, description } = req.body;
        const user = await User.findByIdAndUpdate(
            req.session.user._id,
            { courseCode, description },
            { new: true }
        );
        req.session.user.courseCode = user.courseCode;
        req.session.user.description = user.description;
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Update failed" });
    }
};

exports.toggleHidden = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const user = await User.findById(req.session.user._id);
        user.isHidden = !user.isHidden;
        await user.save();
        req.session.user.isHidden = user.isHidden;
        res.json({ success: true, isHidden: user.isHidden });
    } catch (err) {
        res.status(500).json({ error: "Toggle failed" });
    }
};

exports.toggleDarkMode = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const user = await User.findById(req.session.user._id);
        user.darkMode = !user.darkMode;
        await user.save();
        req.session.user.darkMode = user.darkMode;
        res.json({ success: true, darkMode: user.darkMode });
    } catch (err) {
        res.status(500).json({ error: "Toggle failed" });
    }
};



exports.deleteAccount = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        // Get the password from the request body
        const { password } = req.body;
        if (!password) {
            return res.status(400).json({ error: "Password is required to delete account." });
        }

        const user = await User.findById(req.session.user._id);
        if (!user) return res.status(404).json({ error: "User not found" });

        // Re-authenticate: Compare provided password with the db hash
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            // Log the failure
            await logActivity(req, "AUTH", "FAILURE", "Account deletion failed: Incorrect password.");
            return res.status(401).json({ error: "Incorrect password. Account not deleted." });
        }

        // Proceed with deletion
        await User.findByIdAndDelete(req.session.user._id);
        await Reservation.updateMany({ user: req.session.user._id }, { status: "cancelled" });
        
        // Log the success
        await logActivity(req, "AUTH", "SUCCESS", `User deleted their account (ID: ${user.idNumber}).`);
        
        req.session.destroy(() => {
            res.json({ success: true });
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Delete failed" });
    }
};
