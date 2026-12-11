const Lab = require("../models/Lab");

exports.getLab1 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_Lab1", { lab, user: req.session.user, labNumber: 1 });
};

exports.getLab2 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_Lab2", { lab, user: req.session.user, labNumber: 2 });
};

exports.getLab3 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_Lab3", { lab, user: req.session.user, labNumber: 3 });
};

exports.getAdminLab1 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_AdminLab1", { lab, user: req.session.user, labNumber: 1 });
};

exports.getAdminLab2 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_AdminLab2", { lab, user: req.session.user, labNumber: 2 });
};

exports.getAdminLab3 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_AdminLab3", { lab, user: req.session.user, labNumber: 3 });
};

exports.getManagerLab1 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 1 });
    res.render("labs/QuickLab_ManagerLab1", { lab, user: req.session.user, labNumber: 1 });
};

exports.getManagerLab2 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 2 });
    res.render("labs/QuickLab_ManagerLab2", { lab, user: req.session.user, labNumber: 2 });
};

exports.getManagerLab3 = async (req, res) => {
    const lab = await Lab.findOne({ labNumber: 3 });
    res.render("labs/QuickLab_ManagerLab3", { lab, user: req.session.user, labNumber: 3 });
};