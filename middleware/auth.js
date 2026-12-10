exports.requireAuth = (req, res, next) => {
    if (!req.session.user) return res.redirect("/login");
    next();
};

exports.requireManager = (req, res, next) => {
    if (!req.session.user) return res.redirect("/login");
    if (req.session.user.role !== 'Manager' && !req.session.user.isAdmin) {
        return res.status(403).send("Access Denied");
    }
    next();
};

exports.requireAdmin = (req, res, next) => {
    if (!req.session.user || !req.session.user.isAdmin) return res.redirect("/login");
    next();
};