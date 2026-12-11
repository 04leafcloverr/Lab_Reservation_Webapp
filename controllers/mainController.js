const Reservation = require("../models/Reservation");
const User = require("../models/User"); // Moved this to the top for cleaner code

exports.showMainMenu = async (req, res) => {
    res.render("main/QuickLab_MainMenu", { 
        user: req.session.user,
        lastLogin: req.session.flash?.lastLogin
    });
    delete req.session.flash;
};

exports.showAdminMainMenu = async (req, res) => {
    const lastLogin = req.session.flash?.lastLogin;
    
    res.render("main/QuickLab_AdminMainMenu", { 
        user: req.session.user,
        sessionUser: req.session.user,
        lastLogin: lastLogin 
    });
    
    if (req.session.flash) delete req.session.flash;
};

exports.showManagerMainMenu = async (req, res) => {
    const lastLogin = req.session.flash?.lastLogin;
    
    res.render("main/QuickLab_ManagerMainMenu", { 
        sessionUser: req.session.user, 
        user: req.session.user,
        lastLogin
    });
    
    if (req.session.flash) delete req.session.flash;
};

exports.showManagerReservations = async (req, res) => {
    const searchQuery = req.query.search || "";
    let query = { status: "confirmed" };

    if (searchQuery) {
        query["user.idNumber"] = { $regex: searchQuery, $options: "i" }; 
    }

    const reservations = await Reservation.find(query)
        .populate("user", "firstName lastName idNumber college")
        .populate("lab", "labName building room")
        .sort({ date: 1, startTime: 1 });

    res.render("manager/ManagerReservations", {
        reservations,
        sessionUser: req.session.user,
        searchQuery
    });
};

exports.showManageStudents = async (req, res) => {
    const students = await User.find({ role: "Student", isAdmin: false })
        .sort({ lastName: 1, firstName: 1 });

    res.render("manager/ManagerManageStudents", {
        students,
        sessionUser: req.session.user
    });
};