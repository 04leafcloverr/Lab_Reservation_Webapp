const Reservation = require("../models/Reservation");
 
exports.showMainMenu = async (req, res) => {
    if (!req.session.user) return res.redirect("/login");
    res.render("main/QuickLab_MainMenu", { user: req.session.user });
};
 
exports.showAdminMainMenu = async (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) return res.redirect("/login");
    res.render("main/QuickLab_AdminMainMenu", { user: req.session.user });
};
 