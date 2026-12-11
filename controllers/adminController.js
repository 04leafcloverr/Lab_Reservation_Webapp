const AuditLog = require("../models/AuditLog"); 
const User = require("../models/User");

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