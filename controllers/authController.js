const User = require("../models/User");
const logActivity = require("../utils/auditLogger");
const bcrypt = require("bcrypt");

const skipCooldown =
    process.env.NODE_ENV === "development" &&
    process.env.SKIP_PASSWORD_COOLDOWN === "true";

// ---------- LOGIN PAGE ----------
exports.showLogin = (req, res) => {
    if (req.session.user) {
        if (req.session.user.isAdmin || req.session.user.role === 'Admin') return res.redirect("/adminMainmenu");
        if (req.session.user.role === 'Manager') return res.redirect("/managerMainMenu");
        return res.redirect("/mainmenu");
    }
    res.render("auth/QuickLab_LogIn");
};

// ---------- LOGIN ----------
exports.login = async (req, res) => {
    try {
        const { idNumber, password, rememberMe } = req.body;
        const user = await User.findOne({ idNumber });

        if (!user) {
            await logActivity(req, "AUTH", "FAILURE", "Login failed: account not found.");
            return res.render("auth/QuickLab_LogIn", { error: "Invalid ID number or password." });
        }

        if (user.account_locked_until && user.account_locked_until > Date.now()) {
            await logActivity(req, "AUTH", "FAILURE", "Login denied: account is temporarily locked.");
            return res.render("auth/QuickLab_LogIn", { error: "Account is locked. Try again later." });
        }

        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            user.failed_login_attempts += 1;
            if (user.failed_login_attempts >= 5) {
                user.account_locked_until = new Date(Date.now() + 15 * 60000);
            }
            await user.save();
            await logActivity(req, "AUTH", "FAILURE", `Failed login attempt for ID: ${idNumber}`);
            return res.render("auth/QuickLab_LogIn", { error: "Invalid ID number or password." });
        }

        // --- SUCCESSFUL LOGIN ---
        user.failed_login_attempts = 0;
        user.account_locked_until = null;

        // Capture PREVIOUS last_login BEFORE overwriting
        const previousLogin = user.last_login;

        user.last_login = new Date();
        await user.save();

        // Prevent session fixation
        await new Promise((resolve, reject) => {
            req.session.regenerate(err => err ? reject(err) : resolve());
        });

        if (rememberMe === true || ["true", "on", "1"].includes(rememberMe)) {
            req.session.cookie.maxAge = 21 * 24 * 60 * 60 * 1000;
        } else {
            req.session.cookie.expires = false;
        }

        req.session.user = {
            passwordVersion: String(user.password_changed_at?.getTime()),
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
            role: user.role,
            darkMode: user.darkMode,
            isHidden: user.isHidden
        };

        await logActivity(req, "AUTH", "SUCCESS", `User logged in successfully (ID: ${idNumber})`);

        // ✅ Flash — after session.user, before redirect
        req.session.flash = {
            lastLogin: previousLogin
                ? `Last login: ${previousLogin.toLocaleString()}`
                : `Last login: ${new Date().toLocaleString()}` // <--- Changed this line
        };

        if (user.isAdmin || user.role === 'Admin') {
            return res.redirect("/adminMainmenu");
        }
        if (user.role === 'Manager') {
            return res.redirect("/managerMainMenu");
        }
        return res.redirect("/mainmenu");

    } catch (err) {
        console.error("Login error:", err);
        res.render("auth/QuickLab_LogIn", { error: "An error occurred. Please try again." });
    }
};

// ---------- SIGNUP PAGE ----------
exports.showSignup = (req, res) => {
    res.render("auth/QuickLab_SignUp");
};

// ---------- SIGNUP ----------
exports.signup = async (req, res) => {
    try {
        const { idNumber, email, password, confirmPassword, firstName, middleName, lastName, college, courseCode, resetQuestion, resetAnswer } = req.body;

        // 1. Password Validation — uses `password`, NOT newPassword
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(password)) {
            await logActivity(req, "VALIDATION", "FAILURE", `Signup failed: Weak password (ID: ${idNumber}).`);
            return res.render("auth/QuickLab_SignUp", {
                error: "Password must be at least 8 characters, include an uppercase letter, a lowercase letter, and a number.",
                oldData: { idNumber, email, firstName, middleName, lastName, college, courseCode }
            });
        }

        // 2. Confirm password match
        if (password !== confirmPassword) {
            await logActivity(req, "VALIDATION", "FAILURE", `Signup failed: Passwords do not match (ID: ${idNumber}).`);
            return res.render("auth/QuickLab_SignUp", {
                error: "Passwords do not match.",
                oldData: { idNumber, email, firstName, middleName, lastName, college, courseCode }
            });
        }

        // 3. Check if user exists
        const existing = await User.findOne({ $or: [{ idNumber }, { email }] });
        if (existing) {
            await logActivity(req, "VALIDATION", "FAILURE", `Signup failed: Duplicate ID or email (ID: ${idNumber}).`);
            return res.render("auth/QuickLab_SignUp", {
                error: "ID number or email already in use.",
                oldData: { idNumber, email, firstName, middleName, lastName, college, courseCode }
            });
        }

        // 4. Create user — normalize answer the same way resetPassword compares it
        const salt = await bcrypt.genSalt(10);
        const hashedAnswer = await bcrypt.hash((resetAnswer || "").toLowerCase().trim(), salt);

        const newUser = new User({
            idNumber, email, password,
            firstName, middleName: middleName || "",
            lastName, college, courseCode: courseCode || "",
            course: courseCode || "",
            resetQuestion: resetQuestion || "What is your favorite color?", // Default fallback
            resetAnswer: hashedAnswer
        });
        await newUser.save();

        await logActivity(req, "ADMIN", "SUCCESS", `New account registered: ${idNumber}`);

        res.redirect("/login");

    } catch (err) {
        console.error("Signup error:", err);
        res.render("auth/QuickLab_SignUp", {
            error: "An error occurred. Please try again.",
            oldData: {}
        });
    }
};

// ---------- LOGOUT ----------
exports.logout = async (req, res) => {
    if (req.session.user) {
        await logActivity(req, "AUTH", "SUCCESS", `User logged out (ID: ${req.session.user.idNumber})`);
    }
    req.session.destroy(() => {
        res.redirect("/login");
    });
};

// ---------- CHANGE PASSWORD PAGE ----------
exports.showChangePasswordPage = (req, res) => {
    if (!req.session.user) return res.redirect("/login");
    res.render("auth/QuickLab_ChangePassword", { sessionUser: req.session.user });
};

// ---------- CHANGE PASSWORD ----------
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        const user = await User.findById(req.session.user._id);

        // 1. Verify current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            await logActivity(req, "AUTH", "FAILURE", "Password change failed: Incorrect current password.");
            return res.render("auth/QuickLab_ChangePassword", {
                sessionUser: req.session.user,
                error: "Current password is incorrect."
            });
        }

        // 2. Check if new password matches confirm password
        if (newPassword !== confirmPassword) {
            return res.render("auth/QuickLab_ChangePassword", {
                sessionUser: req.session.user,
                error: "New passwords do not match."
            });
        }

        // 3. Complexity Check
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res.render("auth/QuickLab_ChangePassword", {
                sessionUser: req.session.user,
                error: "Password must be at least 8 characters, include an uppercase letter, a lowercase letter, and a number."
            });
        }

        // 4. 24-hour cooldown (dev bypass supported)
        if (user.password_changed_at && !skipCooldown) {
            const msSinceLastChange = Date.now() - user.password_changed_at.getTime();
            if (msSinceLastChange < 24 * 60 * 60 * 1000) {
                return res.render("auth/QuickLab_ChangePassword", {
                    sessionUser: req.session.user,
                    error: "You must wait at least 24 hours before changing your password again."
                });
            }
        }

        // 5. Prevent reuse of CURRENT password
        const isSameAsCurrent = await bcrypt.compare(newPassword, user.password);
        if (isSameAsCurrent) {
            await logActivity(req, "VALIDATION", "FAILURE", "Password change failed: Attempted to reuse current password.");
            return res.render("auth/QuickLab_ChangePassword", {
                sessionUser: req.session.user,
                error: "You cannot reuse your current password. Please choose a new one."
            });
        }

        // 6. Prevent reuse of PREVIOUS passwords (History check)
        if (user.passwordHistory && user.passwordHistory.length > 0) {
            for (const oldHash of user.passwordHistory) {
                if (await bcrypt.compare(newPassword, oldHash)) {
                    await logActivity(req, "VALIDATION", "FAILURE", "Password change failed: Attempted to reuse an old password.");
                    return res.render("auth/QuickLab_ChangePassword", {
                        sessionUser: req.session.user,
                        error: "You cannot reuse a password you've used in the past. Please choose a new one."
                    });     
                }
            }
        }

        // 7. Save current password to history BEFORE the new one
        user.passwordHistory.push(user.password);
        if (user.passwordHistory.length > 3) {
            user.passwordHistory.shift();
        }

        // 8. Set new password (Mongoose pre-save hook hashes it — do NOT hash manually)
        user.password = newPassword;
        user.password_changed_at = new Date();
        await user.save();

        await logActivity(req, "AUTH", "SUCCESS", "User successfully changed their password.");

        // Redirect to login after destroying session
        req.session.destroy(() => res.redirect("/login"));

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
};

// ---------- FORGOT PASSWORD PAGE ----------
exports.showForgotPassword = (req, res) => {
    res.render("auth/QuickLab_ForgotPassword");
};

// ---------- VERIFY ID & SHOW QUESTION ----------
exports.verifySecurityQuestion = async (req, res) => {
    try {
        const { idNumber } = req.body;
        const user = await User.findOne({ idNumber });

        if (!user) {
            return res.render("auth/QuickLab_ForgotPassword", { error: "ID number not found." });
        }

        // Establish a time-limited, attempt-limited reset flow
        req.session.resetFlow = { id: String(user._id), expires: Date.now() + 600000, attempts: 0 };
        res.redirect(`/reset-password/${user._id}`);
    } catch (err) {
        console.error(err);
        res.render("auth/QuickLab_ForgotPassword", { error: "An error occurred." });
    }
};

// ---------- SHOW RESET PASSWORD PAGE ----------
exports.showResetPassword = async (req, res) => {
    try {
        if (
            req.session.resetFlow?.id !== req.params.id ||
            req.session.resetFlow.expires < Date.now() ||
            req.session.resetFlow.attempts >= 5
        ) {
            // CHANGED: Redirect back to forgot password instead of sending raw text
            return res.render("auth/QuickLab_ForgotPassword", { error: "Session expired or too many attempts. Please try again." });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.redirect("/forgot-password");

        res.render("auth/QuickLab_ResetPassword", {
            userId: user._id,
            question: user.resetQuestion,
            error: null
        });
    } catch (err) {
        res.redirect("/forgot-password");
    }
};

// ---------- VALIDATE ANSWER & RESET PASSWORD ----------
exports.resetPassword = async (req, res) => {
    try {
        const { answer, newPassword, confirmPassword } = req.body;
        if (
            req.session.resetFlow?.id !== req.params.id ||
            req.session.resetFlow.expires < Date.now() ||
            req.session.resetFlow.attempts >= 5
        ) {
            // CHANGED: Redirect back to forgot password instead of sending raw text
            return res.render("auth/QuickLab_ForgotPassword", { error: "Too many incorrect attempts. Please try again." });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.redirect("/forgot-password");

        // Check if passwords match
        if (newPassword !== confirmPassword) {
            return res.render("auth/QuickLab_ResetPassword", { userId: user._id, question: user.resetQuestion, error: "Passwords do not match." });
        }

        // Check complexity
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res.render("auth/QuickLab_ResetPassword", { userId: user._id, question: user.resetQuestion, error: "Password must be at least 8 characters, with uppercase, lowercase, and a number." });
        }

        // Verify the Security Answer (count the attempt)
        req.session.resetFlow.attempts++;
        const isAnswerCorrect = await bcrypt.compare(answer.toLowerCase().trim(), user.resetAnswer);
        if (!isAnswerCorrect) {
            await logActivity(req, "VALIDATION", "FAILURE", `Failed password reset (incorrect security answer) for ID: ${user.idNumber}`);
            return res.render("auth/QuickLab_ResetPassword", { userId: user._id, question: user.resetQuestion, error: "Incorrect answer to the security question." });
        }

        // Check Password History
        for (const oldHash of user.passwordHistory) {
            if (await bcrypt.compare(newPassword, oldHash)) {
                return res.render("auth/QuickLab_ResetPassword", { userId: user._id, question: user.resetQuestion, error: "You cannot reuse a recent password." });
            }
        }

        // Save old password to history
        user.passwordHistory.push(user.password);
        if (user.passwordHistory.length > 3) user.passwordHistory.shift();

        // Set new password (Mongoose pre-save hook hashes it)
        user.password = newPassword;
        user.password_changed_at = new Date();
        user.failed_login_attempts = 0; // Unlock account if it was locked
        user.account_locked_until = null;
        await user.save();

        await logActivity(req, "AUTH", "SUCCESS", `User successfully reset password via security question (ID: ${user.idNumber})`);

        delete req.session.resetFlow;
        res.redirect("/login");

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
};