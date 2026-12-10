require('dotenv').config();
 
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const session = require("express-session");
const hbs = require("hbs");
const logActivity = require("./utils/auditLogger");

const app = express();
 
// View engine
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));
 
// Register HBS partials if any
if (require("fs").existsSync(path.join(__dirname, "views", "partials"))) hbs.registerPartials(path.join(__dirname, "views", "partials"));
 
// Register HBS helpers
hbs.registerHelper("eq", (a, b) => a === b);
hbs.registerHelper("json", (obj) => JSON.stringify(obj));
hbs.registerHelper("multiply", (a, b) => a * b);
 
// Static files
app.use(express.static(path.join(__dirname, "public")));
 
// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
 
// Session
app.use(session({
    secret: process.env.SESSION_SECRET || (() => { throw new Error("SESSION_SECRET required"); })(),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 21 * 24 * 60 * 60 * 1000 // 3 weeks default
    }
}));
 
// Make session user available to all views
app.use((req, res, next) => {
    res.locals.sessionUser = req.session.user || null;
    next();
});
 
// Routes
const authRoutes = require("./routes/authRoutes");
app.use("/", authRoutes);
 
const mainRoutes = require("./routes/mainRoutes");
app.use("/", mainRoutes);
 
const userRoutes = require("./routes/userRoutes");
app.use("/", userRoutes);
 
const profileRoutes = require("./routes/profileRoutes");
app.use("/", profileRoutes);
 
const labRoutes = require("./routes/labRoutes");
app.use("/", labRoutes);
 
const reservationRoutes = require("./routes/reservationRoutes");
app.use("/", reservationRoutes);

const adminRoutes = require('./routes/adminRoutes');
app.use("/", adminRoutes);


app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Endpoint not found" });}
    
    res.status(404).render("errors/QuickLab_404");
});

app.use(async (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if(err.status === 400){
        if (err.type === "entity.parse.failed") {
            await logActivity(req, "VALIDATION", "FAILURE", "Could not parse request body.");
        }

        if (req.path.startsWith("/api/")) {
            return res.status(400).json({ error: "Bad Request" });
        }

        return res.status(400).render("errors/QuickLab_400");
    }

    console.error(err);

    if (req.path.startsWith("/api/")) {
        return res.status(500).json({ error: "Internal Server Error" });
    }
    
    res.status(500).render("errors/QuickLab_500");
});
 
// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/quicklab")
    .then(() => console.log("Connected to MongoDB"))
    .catch(err => console.error("MongoDB connection error:", err.message));
 
const cron = require('node-cron');
const Reservation = require('./models/Reservation');
const Lab = require('./models/Lab');
const { sendExpirationWarningEmail } = require('./utils/emailService');
 
cron.schedule('* * * * *', async () => {
    try {
        const reservations = await Reservation.find({ status: "confirmed" }).populate('user');
 
        for (const r of reservations) {
            const [endHour, endMinute] = r.endTime.split(":").map(Number);
 
            const endDate = new Date();
            endDate.setHours(endHour, endMinute, 0, 0);
 
            const diff = endDate - new Date();
 
            if (diff <= 10 * 60000 && diff > 0) {
                const labContext = { room: `Lab ${r.labNumber}` };
 
                let userTarget = r.isWalkIn
                    ? {
                        email: r.walkInStudentEmail,
                        fullName: `${r.walkInFirstName} ${r.walkInLastName}`
                      }
                    : r.user;
 
                if (userTarget) {
                    console.log("Triggering expiration warning for:", userTarget.email);
                    await sendExpirationWarningEmail(userTarget, r, labContext);
                }
            }
        }
    } catch(err) {
        console.error("Cron Job Error: ", err);
    }
});
 
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
