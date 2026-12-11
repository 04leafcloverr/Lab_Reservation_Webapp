const Lab = require("../models/Lab");

function requireAuth(req, res, next) {
    if (!req.session.user) return res.redirect("/login");
    next();
}

// Allow both Admin and Manager
function requireStaff(req, res, next) {
    if (!req.session.user) return res.redirect("/login");
    
    const isAdmin = req.session.user.isAdmin || req.session.user.role === 'Admin';
    const isManager = req.session.user.role === 'Manager';
    
    if (!isAdmin && !isManager) {
        return res.redirect("/mainmenu"); // Send students back to their menu
    }
    next();
}

exports.getLab1 = [requireAuth, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_Lab1", { lab, user: req.session.user, labNumber: 1 });
}];

exports.getLab2 = [requireAuth, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_Lab2", { lab, user: req.session.user, labNumber: 2 });
}];

exports.getLab3 = [requireAuth, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_Lab3", { lab, user: req.session.user, labNumber: 3 });
}];

// Admin Lab Views
exports.getAdminLab1 = [requireStaff, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_AdminLab1", { lab, user: req.session.user, labNumber: 1 });
}];

exports.getAdminLab2 = [requireStaff, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_AdminLab2", { lab, user: req.session.user, labNumber: 2 });
}];

exports.getAdminLab3 = [requireStaff, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_AdminLab3", { lab, user: req.session.user, labNumber: 3 });
}];

// Manager Lab Views
exports.getManagerLab1 = [requireStaff, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_ManagerLab1", { lab, user: req.session.user, labNumber: 1 });
}];

exports.getManagerLab2 = [requireStaff, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_ManagerLab2", { lab, user: req.session.user, labNumber: 2 });
}];

exports.getManagerLab3 = [requireStaff, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_ManagerLab3", { lab, user: req.session.user, labNumber: 3 });
}];