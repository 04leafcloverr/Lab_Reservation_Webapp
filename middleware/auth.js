const User = require('../models/User');
const logActivity = require("../utils/auditLogger");
const roles = ['Student', 'Staff', 'Manager', 'Admin'];

async function denyAccess(req, res, status, message) {
    const route = req.route?.path || "protected route";
    await logActivity(req, "ACCESS", "FAILURE", `Access denied: ${req.method} ${route}`);
    return res.status(status).json({ error: message });
}

const authorize = (...allowed) => async (req, res, next) => {
  try {
    const id = req.session?.user?._id;
    if (!id) return denyAccess(req, res, 401, "Login required");
    const user = await User.findById(id);
    if (!user || !roles.includes(user.role) || user.account_locked_until > new Date()) return denyAccess(req, res, 401, "Invalid session");
    const role = user.isAdmin ? 'Admin' : user.role;
    if (!allowed.includes(role)) {
        return denyAccess(req, res, 403, "Forbidden");
    }
    if (req.session.user.passwordVersion !== String(user.password_changed_at?.getTime())) return denyAccess(req, res, 401, "Please log in again");
    Object.assign(req.session.user, {role, isAdmin: role === 'Admin'});
    res.locals.sessionUser = req.session.user;
    req.authUser = user;
    next();
  } catch (err) { return res.status(503).json({error: 'Authorization unavailable'}); }
};
exports.requireAuth = authorize(...roles);
exports.requireAdmin = authorize('Admin');
exports.requireManager = authorize('Manager', 'Admin');
exports.reauthenticate = (field = 'currentPassword') => async (req,res,next) => {
  try {
    const password = req.body?.[field];
    if (typeof password !== 'string' || !password.length || Buffer.byteLength(password)>72) return res.status(400).json({error:'Current password required'});
    if (!req.authUser || !(await req.authUser.comparePassword(password))) {
        await logActivity(req, "AUTH", "FAILURE", "Current password verification failed.");
        return res.status(403).json({ error: "Incorrect current password" });
    }
    next();
  } catch { return res.status(503).json({error:'Reauthentication unavailable'}); }
};
