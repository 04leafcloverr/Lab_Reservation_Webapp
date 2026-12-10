const User = require("../models/User");

exports.showLogin = (req, res) => {
    if (req.session.user) {
        return req.session.user.isAdmin
            ? res.redirect("/adminMainmenu")
            : res.redirect("/mainmenu");
    }
    res.render("auth/QuickLab_LogIn");
};

exports.login = async (req, res) => {
    try {
        const { idNumber, password, rememberMe } = req.body;
        const user = await User.findOne({ idNumber });

        if (!user || !(await user.comparePassword(password))) {
            return res.render("auth/QuickLab_LogIn", { error: "Invalid ID number or password." });
        }

        // Set session duration based on remember me
        if (rememberMe) {
            req.session.cookie.maxAge = 21 * 24 * 60 * 60 * 1000; // 3 weeks
        } else {
            req.session.cookie.expires = false; // Session cookie only
        }

        req.session.user = {
            _id: user._id,
            idNumber: user.idNumber,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            fullName: user.fullName,
            initials: user.initials,
            college: user.college,
            course: user.course,
            courseCode: user.courseCode,
            description: user.description,
            avatar: user.avatar,
            isAdmin: user.isAdmin,
            darkMode: user.darkMode,
            isHidden: user.isHidden
        };

        if (user.isAdmin) {
            return res.redirect("/adminMainmenu");
        }
        res.redirect("/mainmenu");
    } catch (err) {
        console.error("Login error:", err);
        res.render("auth/QuickLab_LogIn", { error: "An error occurred. Please try again." });
    }
};

exports.showSignup = (req, res) => {
    res.render("auth/QuickLab_SignUp");
};

exports.signup = async (req, res) => {
    try {
        console.log("SIGNUP BODY:", req.body);
        
        const { idNumber, email, password, confirmPassword, firstName, middleName, lastName, college, courseCode } = req.body;

        if (password !== confirmPassword) {
            return res.render("auth/QuickLab_SignUp", { error: "Passwords do not match." });
        }

        const existing = await User.findOne({ $or: [{ idNumber }, { email }] });
        if (existing) {
            return res.render("auth/QuickLab_SignUp", { error: "ID number or email already in use." });
        }

        const newUser = new User({
            idNumber, email, password, firstName,
            middleName: middleName || "",
            lastName, college, courseCode: courseCode || "",
            course: courseCode || ""
        });
        await newUser.save();

        res.redirect("/login");
    } catch (err) {
        console.error("Signup error:", err);
        res.render("auth/QuickLab_SignUp", { error: "An error occurred. Please try again." });
    }
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect("/login");
    });
};
