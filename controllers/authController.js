const User = require("../models/User");
const logActivity = require("../utils/auditLogger"); // for auditing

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

        // Generic error message if user does not exist
        if (!user) {
            return res.render("auth/QuickLab_LogIn", { error: "Invalid ID number or password." });
        }

        // Check if account is locked before checking password
        if (user.account_locked_until && user.account_locked_until > Date.now()) {
            return res.render("auth/QuickLab_LogIn", { error: "Account is locked. Try again later." });
        }

        // Check password ONCE using your Mongoose method
        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            // FAILED LOGIN 
            
            // Increment failed attempts
            user.failed_login_attempts += 1;
            
            // Lock account if >= 5 attempts
            if (user.failed_login_attempts >= 5) {
                user.account_locked_until = new Date(Date.now() + 15 * 60000); // Lock for 15 mins
            }
            await user.save();

            // Log the FAILED attempt using your helper function
            await logActivity(req, "AUTH", "FAILURE", `Failed login attempt for ID: ${idNumber}`);
            
            return res.render("auth/QuickLab_LogIn", { error: "Invalid ID number or password." });
        }

        // SUCCESSFUL LOGIN 

        // Reset lockout counters
        user.failed_login_attempts = 0;
        user.account_locked_until = null;
        
        // Update last login 
        user.last_login = new Date();
        await user.save();

        // Log the succesful  attempt
        await logActivity(req, "AUTH", "SUCCESS", `User logged in successfully (ID: ${idNumber})`);

        // Set session duration based on remember me
        if (rememberMe) {
            req.session.cookie.maxAge = 21 * 24 * 60 * 60 * 1000; // 3 weeks
        } else {
            req.session.cookie.expires = false; // Session cookie only
        }

        // Set session user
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
            role: user.role, // role based middleware 
            darkMode: user.darkMode,
            isHidden: user.isHidden
        };

        // Redirect based on role
        if (user.isAdmin || user.role === 'Admin') {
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

        // audit log: account creation
        await logActivity(req, "ADMIN", "SUCCESS", `New account registered: ${idNumber}`);

        res.redirect("/login");
    } catch (err) {
        console.error("Signup error:", err);
        res.render("auth/QuickLab_SignUp", { error: "An error occurred. Please try again." });
    }
};

exports.logout = async (req, res) => {
    // audit log: logout
    if (req.session.user) {
        await logActivity(req, "AUTH", "SUCCESS", `User logged out (ID: ${req.session.user.idNumber})`);
    }
    
    req.session.destroy(() => {
        res.redirect("/login");
    });
};

function requireManager(req, res, next) {
    // Checks if user is admin or manager
    if (!req.session.user || (req.session.user.role !== 'Manager' && !req.session.user.isAdmin)) {
        return res.status(403).send("Access Denied");
    }
    next();
}
