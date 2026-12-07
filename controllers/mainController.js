const Reservation = require("../models/Reservation");
 
exports.showMainMenu = async (req, res) => {
    if (!req.session.user) return res.redirect("/login");
    res.render("main/QuickLab_MainMenu", { 
        user: req.session.user,
        lastLogin: req.session.flash?.lastLogin
     });
     delete req.session.flash;
};
 
exports.showAdminMainMenu = async (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) return res.redirect("/login");
    res.render("main/QuickLab_AdminMainMenu", { user: req.session.user });
};

exports.showManagerReservations = async (req, res) => {
    const reservations = await Reservation.find({ status: "confirmed" })
        .populate("user", "firstName lastName idNumber college")
        .populate("lab", "labName building room")
        .sort({ date: 1, startTime: 1 });
    res.render("manager/ManagerReservations", {
        reservations,
        sessionUser: req.session.user
    });
};
 