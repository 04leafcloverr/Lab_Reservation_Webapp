const User = require("../models/User");
const Reservation = require("../models/Reservation");

exports.showProfile = async (req, res) => {
    if (!req.session.user) return res.redirect("/login");
    try {
        const user = await User.findById(req.session.user._id);
        const reservations = await Reservation.find({
            user: user._id,
            status: "confirmed"
        }).sort({ date: 1, startTime: 1 });

        res.render("profile/QuickLab_ProfileView", {
            user,
            reservations,
            fullName: user.fullName,
            initials: user.initials
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.showAdminProfile = async (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) return res.redirect("/login");
    try {
        const user = await User.findById(req.session.user._id);
        res.render("profile/Admin_ProfileView", {
            user,
            fullName: user.fullName,
            initials: user.initials
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.updateProfile = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const { courseCode, description } = req.body;
        const user = await User.findByIdAndUpdate(
            req.session.user._id,
            { courseCode, description },
            { new: true }
        );
        req.session.user.courseCode = user.courseCode;
        req.session.user.description = user.description;
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Update failed" });
    }
};

exports.toggleHidden = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const user = await User.findById(req.session.user._id);
        user.isHidden = !user.isHidden;
        await user.save();
        req.session.user.isHidden = user.isHidden;
        res.json({ success: true, isHidden: user.isHidden });
    } catch (err) {
        res.status(500).json({ error: "Toggle failed" });
    }
};

exports.toggleDarkMode = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const user = await User.findById(req.session.user._id);
        user.darkMode = !user.darkMode;
        await user.save();
        req.session.user.darkMode = user.darkMode;
        res.json({ success: true, darkMode: user.darkMode });
    } catch (err) {
        res.status(500).json({ error: "Toggle failed" });
    }
};

exports.deleteAccount = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        await User.findByIdAndDelete(req.session.user._id);
        await Reservation.updateMany({ user: req.session.user._id }, { status: "cancelled" });
        req.session.destroy(() => {
            res.json({ success: true });
        });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
};
