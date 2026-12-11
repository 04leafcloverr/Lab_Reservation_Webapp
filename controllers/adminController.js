const AuditLog = require("../models/AuditLog"); 
const User = require("../models/User");
const logActivity = require("../utils/auditLogger");

exports.showLogsPage = (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) {
        return res.redirect("/login");
    }
    res.render("logs/QuickLab_AdminLogs", { sessionUser: req.session.user }); 
};

exports.getAuditLogsAPI = async (req, res) => {
    try {
        if (!req.session.user || !req.session.user.isAdmin) {
            return res.status(403).json({ error: "Forbidden" });
        }
        const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(500); 
        res.json(logs);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
};

exports.showManageUsers = async (req, res) => {
    try {
        if (!req.session.user || !req.session.user.isAdmin) {
            return res.redirect("/login");
        }
        const users = await User.find().sort({ lastName: 1, firstName: 1 });
        res.render("admin/admin-ManageUsers", { 
            sessionUser: req.session.user,
            users: users
        });
    } catch (err) {
        console.error("Error fetching users:", err);
        res.status(500).send("Server Error");
    }
};

exports.updateUserAccount = async (req, res, next) => {
    try {
        const { firstName, lastName, email, college } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { firstName, lastName, email, college },
            { runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        await logActivity(req, "ADMIN", "SUCCESS", `Admin updated account ${user.idNumber}.`);
        return res.json({ success: true });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: "That email is already in use." });
        }

        return next(err);
    }
};