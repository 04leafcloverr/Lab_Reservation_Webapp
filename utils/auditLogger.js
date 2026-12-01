// blueprint for the audit format in the mongoose

const AuditLog = require("../models/AuditLog"); // from AuditLog schema

// Updated to accept eventType and status
async function logActivity(req, eventType, status, activity) {
    try {
        // Safely get the user (in case they are not logged in, like during a failed login)
        const user = req.session && req.session.user ? req.session.user : null;

        await AuditLog.create({
            username: user ? user.email : "Unknown/Guest",
            userRole: user ? user.role : "Guest",
            eventType: eventType, // e.g., 'AUTH', 'ACCESS', 'VALIDATION'
            status: status,       // e.g., 'SUCCESS', 'FAILURE'
            ipAddress: req.ip || req.connection.remoteAddress || "Unknown IP",
            activity: activity
        });
    } catch (error) {
        // We console.log the error so the app doesn't crash if logging fails
        console.log("Audit log error:", error);
    }
}

module.exports = logActivity;
