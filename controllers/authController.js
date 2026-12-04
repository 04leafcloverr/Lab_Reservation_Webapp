const User = require("../models/User");
const logActivity = require("../utils/auditLogger"); 
const bcrypt = require("bcrypt"); 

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

            // Log the failed attempt using your helper function
            await logActivity(req, "AUTH", "FAILURE", `Failed login attempt for ID: ${idNumber}`);
            
            return res.render("auth/QuickLab_LogIn", { error: "Invalid ID number or password." });
        }

        // for successful login

        // reset lockout counters
        user.failed_login_attempts = 0;
        user.account_locked_until = null;
        
        // updated last login
        user.last_login = new Date();
        await user.save();

        // to log the successful attempt
        await logActivity(req, "AUTH", "SUCCESS", `User logged in successfully (ID: ${idNumber})`);

        // Set session duration based on remember m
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
            role: user.role, // for role-based middleware works!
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

        // password Validation
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.render("auth/QuickLab_SignUp", { 
                error: "Password must be at least 8 characters, include an uppercase letter, a lowercase letter, and a number.",
                oldData: req.body // server passes the package back
            });
        }

        // check if user exists
        const existing = await User.findOne({ $or: [{ idNumber }, { email }] });
        if (existing) {
            return res.render("auth/QuickLab_SignUp", { 
                error: "ID number or email already in use.",
                oldData: req.body // server passes the package back
            });
        }

        // create the new user
        const newUser = new User({
            idNumber, email, password, firstName,
            middleName: middleName || "",
            lastName, college, courseCode: courseCode || "",
            course: courseCode || ""
        });
        await newUser.save();

        // to log the account creation
        await logActivity(req, "ADMIN", "SUCCESS", `New account registered: ${idNumber}`);

        res.redirect("/login");
        
    } catch (err) {
        console.error("Signup error:", err);
        // to catch errors (like if the database crashes)
        res.render("auth/QuickLab_SignUp", { 
            error: "An error occurred. Please try again.",
            oldData: req.body // server passes the package back
        });
    }
};


exports.showLogsPage = (req, res) => { res.render('QuickLab_AdminLogs', { sessionUser: req.session.user }); }

exports.logout = async (req, res) => {
    // to Log logout
    if (req.session.user) {
        await logActivity(req, "AUTH", "SUCCESS", `User logged out (ID: ${req.session.user.idNumber})`);
    }
    
    req.session.destroy(() => {
        res.redirect("/login");
    });
};

exports.showChangePasswordPage = (req, res) => {
    if (!req.session.user) return res.redirect("/login");
    res.render("auth/QuickLab_ChangePassword", { sessionUser: req.session.user });
};

exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        const user = await User.findById(req.session.user._id);

        // verify current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            await logActivity(req, "AUTH", "FAILURE", "Password change failed: Incorrect current password.");
            // FIXED PATH HERE
            return res.render("auth/QuickLab_ChangePassword", { 
                sessionUser: req.session.user, 
                error: "Current password is incorrect." 
            });
        }

        // check if new password matches confirm password
        if (newPassword !== confirmPassword) {
        
            return res.render("auth/QuickLab_ChangePassword", { 
                sessionUser: req.session.user, 
                error: "New passwords do not match." 
            });
        }

        // check 24 hour rule
        if (user.password_changed_at) {
            const msSinceLastChange = Date.now() - user.password_changed_at.getTime();
            const daysSinceLastChange = msSinceLastChange / (1000 * 60 * 60 * 24);
            
            if (daysSinceLastChange < 1) {
                await logActivity(req, "VALIDATION", "FAILURE", "Password change failed: Password was changed less than 24 hours ago.");
                // fixed path
                return res.render("auth/QuickLab_ChangePassword", { 
                    sessionUser: req.session.user, 
                    error: "You must wait at least 24 hours before changing your password again." 
                });
            }
        }

        // prevent password reuse
        const isSameAsOld = await bcrypt.compare(newPassword, user.password);
        
        if (isSameAsOld) {
            await logActivity(req, "VALIDATION", "FAILURE", "Password change failed: Attempted to reuse old password.");
            // fixed path
            return res.render("auth/QuickLab_ChangePassword", { 
                sessionUser: req.session.user, 
                error: "You cannot reuse your current password. Please choose a new one." 
            });
        }

        // hash and save the new passwrod
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.password_changed_at = new Date(); 
        await user.save();

        await logActivity(req, "AUTH", "SUCCESS", "User successfully changed their password.");
        
        res.redirect("/profile"); 

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
};

function requireManager(req, res, next) {
    // Check if user is admin or manager
    if (!req.session.user || (req.session.user.role !== 'Manager' && !req.session.user.isAdmin)) {
        return res.status(403).send("Access Denied");
    }
    next();
}
