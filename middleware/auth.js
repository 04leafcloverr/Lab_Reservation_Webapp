const User = require('../models/User');
const roles = ['Student', 'Staff', 'Manager', 'Admin'];
const authorize = (...allowed) => async (req, res, next) => {
  try {
    const id = req.session?.user?._id;
    if (!id) return res.status(401).json({error: 'Login required'});
    const user = await User.findById(id);
    if (!user || !roles.includes(user.role) || user.account_locked_until > new Date()) return res.status(401).json({error: 'Invalid session'});
    const role = user.isAdmin ? 'Admin' : user.role;
    if (!allowed.includes(role)) return res.status(403).json({error: 'Forbidden'});
    if (req.session.user.passwordVersion !== String(user.password_changed_at?.getTime())) return res.status(401).json({error: 'Please log in again'});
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
    if (!req.authUser || !await req.authUser.comparePassword(password)) return res.status(403).json({error:'Incorrect current password'});
    next();
  } catch { return res.status(503).json({error:'Reauthentication unavailable'}); }
};
