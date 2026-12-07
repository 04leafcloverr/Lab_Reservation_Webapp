const AuditLog = require("../models/AuditLog");

exports.showLogsPage = (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) {
        return res.redirect("/login"); // Security check
    }
    res.render("logs/QuickLab_AdminLogs", { sessionUser: req.session.user }); 
};

// 2. Fetch the data for the page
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