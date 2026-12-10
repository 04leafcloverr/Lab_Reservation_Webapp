const logActivity = require("../utils/auditLogger");
const User = require("../models/User");
const Reservation = require("../models/Reservation");

exports.searchUsers = async (req, res) => {
    const searchTerm = req.query.q || "";
    try {
        const users = await User.find({
            isAdmin: false,
            $or: [
                { firstName: { $regex: searchTerm, $options: "i" } },
                { lastName: { $regex: searchTerm, $options: "i" } },
                { email: { $regex: searchTerm, $options: "i" } },
                { idNumber: { $regex: searchTerm, $options: "i" } }
            ]
        }).limit(10);

        res.json(users.map(u => ({
            _id: u._id,
            name: u.fullName,
            email: u.isHidden ? "Hidden" : u.email,
            college: u.isHidden ? "Hidden" : u.college,
            course: u.isHidden ? "Hidden" : u.course,
            initials: u.initials,
            isHidden: u.isHidden
        })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        // Get their reservations (respect hidden status for non-admins)
        const isAdmin = req.session.user && req.session.user.isAdmin;
        const reservations = await Reservation.find({
            user: user._id,
            status: "confirmed",
            ...(isAdmin ? {} : {isAnonymous:false})
        }).sort({ date: 1, startTime: 1 });

        res.json({
            _id: user._id,
            name: user.fullName,
            email: user.isHidden ? "Hidden" : user.email,
            college: user.isHidden ? "Hidden" : user.college,
            course: user.isHidden ? "Hidden" : user.course,
            courseCode: user.isHidden ? "Hidden" : user.courseCode,
            description: user.description,
            initials: user.initials,
            avatar: user.avatar || null,
            isHidden: user.isHidden,
            reservations: user.isHidden ? [] : reservations
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getMyProfile = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const user = await User.findById(req.session.user._id);
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({
            _id: user._id,
            name: user.fullName,
            email: user.email,
            college: user.college,
            course: user.course,
            courseCode: user.courseCode,
            description: user.description,
            initials: user.initials,
            avatar: user.avatar || null
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};


exports.updateProfile = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const { firstName, lastName, college, course, courseCode, description, avatar, isHidden, darkMode } = req.body;

        const user = await User.findById(req.session.user._id);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (college) user.college = college;
        if (course) user.course = course;
        if (courseCode !== undefined) user.courseCode = courseCode;
        if (description !== undefined) user.description = description;
        if (avatar !== undefined) user.avatar = avatar;
        if (isHidden !== undefined) user.isHidden = isHidden;
        if (darkMode !== undefined) user.darkMode = darkMode;

        await user.save();

        req.session.user = {
            ...req.session.user,
            firstName: user.firstName,
            lastName: user.lastName
        };

        res.json({success:true});
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.deleteMyAccount = async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: "Not logged in" });
    try {
        const userId = req.session.user._id;
        await Reservation.deleteMany({ user: userId });
        await User.findByIdAndDelete(userId);
        req.session.destroy((err) => {
            if (err) return res.status(500).json({ message: "Error clearing session" });
            res.json({ message: "Account deleted" });
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.createTechnician = async (req, res) => {
    if (!req.session.user || !req.session.user.isAdmin) return res.status(403).json({ error: "Unauthorized" });
    try {
        const { idNumber, email, password, firstName, lastName, college, course } = req.body;
        const existing = await User.findOne({ $or: [{ idNumber }, { email }] });
        if (existing) return res.status(400).json({ message: "User exists" });
        const tech = new User({ idNumber, email, password, firstName, lastName, college, course, 
            isAdmin: false, 
            role: 'Manager'
        });

        await tech.save();
        res.status(201).json({success:true, id:tech._id});
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.deleteAnyUser = async (req, res) => {
    const isAdmin = req.session.user?.isAdmin;
    const isManager = req.session.user?.role === 'Manager';

    if (!isAdmin && !isManager) return res.status(403).json({ error: "Unauthorized" });

    const userId = req.params.id;
    const target = await User.findById(userId);
    if (!target) return res.status(404).json({ message: "User not found" });

    // Managers can only delete students, not other Managers or Admins
    if (isManager && !isAdmin && (target.role !== 'Student' || target.isAdmin)) {
        return res.status(403).json({ error: "Managers can only delete students." });
    }

    await Reservation.deleteMany({ user: userId });
    await User.findByIdAndDelete(userId);
    await logActivity(req, "ADMIN", "SUCCESS", `${isManager ? 'Manager' : 'Admin'} deleted user ${target.idNumber}.`);
    res.json({ message: "User deleted" });
};
