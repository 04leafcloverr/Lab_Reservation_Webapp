const AuditLog = require("../models/AuditLog");
const logActivity = require("../utils/auditLogger");

exports.showLogsPage = async (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) {
        await logActivity(req, "ACCESS", "FAILURE", "Denied access to audit logs page.");
        return res.redirect("/login"); // Security check
    }
    res.render("logs/QuickLab_AdminLogs", { sessionUser: req.session.user }); 
};

// 2. Fetch the data for the page
exports.getAuditLogsAPI = async (req, res, next) => {
    try {
        if (!req.session.user || !req.session.user.isAdmin) {
            await logActivity(req, "ACCESS", "FAILURE", "Denied access to audit logs API.");
            return res.status(403).json({ error: "Forbidden" });
        }
        const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(500); 
        res.json(logs);
    } catch (err) {
        return next(err); //pass the error to the error-handling middleware
    }
};