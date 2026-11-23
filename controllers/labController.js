const Lab = require("../models/Lab");

function requireAuth(req, res, next) {
    if (!req.session.user) return res.redirect("/login");
    next();
}

function requireAdmin(req, res, next) {
    if (!req.session.user || !req.session.user.isAdmin) return res.redirect("/login");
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

exports.getAdminLab1 = [requireAdmin, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_AdminLab1", { lab, user: req.session.user, labNumber: 1 });
}];

exports.getAdminLab2 = [requireAdmin, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_AdminLab2", { lab, user: req.session.user, labNumber: 2 });
}];

exports.getAdminLab3 = [requireAdmin, async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_AdminLab3", { lab, user: req.session.user, labNumber: 3 });
}];
