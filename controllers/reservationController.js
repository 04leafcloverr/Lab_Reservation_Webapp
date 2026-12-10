const Reservation = require("../models/Reservation");
const Lab = require("../models/Lab");
const User = require("../models/User");
const { sendConfirmationEmail } = require("../utils/emailService");
const logActivity = require("../utils/auditLogger");

const TIME_SLOTS = [
    "07:00","07:30","08:00","08:30","09:00","09:30",
    "10:00","10:30","11:00","11:30","12:00","12:30",
    "13:00","13:30","14:00","14:30","15:00"
];

// GET all reservations for a specific lab and date (for seat map)
exports.getLabReservations = async (req, res) => {
    try {
        const { labNumber, date } = req.query;
        const lab = await Lab.findOne({ labNumber: parseInt(labNumber) });
        if (!lab) return res.json([]);

        const reservations = await Reservation.find({
            lab: lab._id,
            date: date,
            status: "confirmed"
        }).populate("user", "firstName lastName idNumber email isHidden");

        const isAdmin = req.session.user && req.session.user.isAdmin;

        const formatted = reservations.map(r => {
            let displayName = "Unknown";
            if (r.isWalkIn) {
                displayName = `${r.walkInFirstName} ${r.walkInLastName}`;
            } else if (r.isAnonymous && !isAdmin) {
                displayName = "Anonymous";
            } else if (r.user) {
                displayName = `${r.user.firstName} ${r.user.lastName}`;
            }

            return {
                _id: r._id,
                seatNumber: r.seatNumber,
                seatLabel: r.seatLabel,
                startTime: r.startTime,
                endTime: r.endTime,
                duration: r.duration,
                date: r.date,
                isAnonymous: r.isAnonymous,
                displayName,
                isOwner: req.session.user && r.user && r.user._id.toString() === req.session.user._id.toString(),
                isWalkIn: r.isWalkIn
            };
        });

        res.json(formatted);
    } catch (err) {
        console.error("getLabReservations error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// GET maintenance seats for a lab
exports.getMaintenanceSeats = async (req, res) => {
    try {
        const { labNumber } = req.query;
        const lab = await Lab.findOne({ labNumber: parseInt(labNumber) });
        if (!lab) return res.json([]);
        const maintenanceSeats = lab.seats
            .filter(s => s.isUnderMaintenance)
            .map(s => s.seatNumber);
        res.json(maintenanceSeats);
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
};

// POST create a new reservation (user)
exports.createReservation = async (req, res) => {
    try {
        if (!req.session.user) return res.status(401).json({ error: "Not logged in" });

        const { labNumber, seatNumber, date, startTime, duration, isAnonymous } = req.body;

        if (!labNumber || !seatNumber || !date || !startTime || !duration) {
            await logActivity(req, "VALIDATION", "FAILURE", "Booking failed: Missing required fields.");
            return res.status(400).json({ error: "Missing required fields" });
        }

        const lab = await Lab.findOne({ labNumber: parseInt(labNumber) });
        if (!lab) {
            await logActivity(req, "VALIDATION", "FAILURE", `Booking failed: Lab ${labNumber} does not exist.`);
            return res.status(404).json({ error: "Lab not found" });
        }

        const seat = lab.seats.find(s => s.seatNumber === parseInt(seatNumber));
        if (!seat) {
            await logActivity(req, "VALIDATION", "FAILURE", `Booking failed: Seat ${seatNumber} does not exist.`);
            return res.status(404).json({ error: "Seat not found" });
        }

        if (seat.isUnderMaintenance) {
            await logActivity(req, "VALIDATION", "FAILURE", `Booking failed: Seat ${seatNumber} under maintenance.`);
            return res.status(400).json({ error: "Seat is under maintenance" });
        }

        const today = new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"});
        if (date < today) {
            await logActivity(req, "VALIDATION", "FAILURE", `Booking failed: Attempted to book past date (${date}).`);
            return res.status(400).json({ error: "Cannot book a date in the past" });
        }

        const startIdx = TIME_SLOTS.indexOf(startTime);
        const dur = parseInt(duration);
        if (startIdx < 0 || startIdx + dur > TIME_SLOTS.length || date < new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"})) return res.status(400).json({error:"Invalid booking window"});
        const todayManila = new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"});
        const maxDate = new Date(Date.parse(todayManila + "T00:00:00Z") + 7*86400000).toISOString().slice(0,10);
        if (date > maxDate || new Date(`${date}T${startTime}:00+08:00`) <= new Date()) return res.status(400).json({error:"Booking must start in the future within seven days"});
        const occupiedSlots = TIME_SLOTS.slice(startIdx, startIdx + dur);

        const conflict = await Reservation.findOne({
            lab: lab._id,
            seatNumber: parseInt(seatNumber),
            date,
            status: "confirmed",
            startTime: { $in: occupiedSlots }
        });

        if (!conflict) {
            const allForSeat = await Reservation.find({
                lab: lab._id,
                seatNumber: parseInt(seatNumber),
                date,
                status: "confirmed"
            });

            for (const r of allForSeat) {
                const rStart = TIME_SLOTS.indexOf(r.startTime);
                const rSlots = TIME_SLOTS.slice(rStart, rStart + r.duration);
                const hasOverlap = occupiedSlots.some(s => rSlots.includes(s));
                if (hasOverlap) {
                    await logActivity(req, "VALIDATION", "FAILURE", `Booking failed: Seat conflict at ${startTime}.`);
                    return res.status(400).json({ error: "Seat is already reserved for this time slot" });
                }
            }
        } else {
            await logActivity(req, "VALIDATION", "FAILURE", `Booking failed: Seat conflict at ${startTime}.`);
            return res.status(400).json({ error: "Seat is already reserved for this time slot" });
        }

        const reservation = new Reservation({
            user: req.session.user._id,
            lab: lab._id,
            labNumber: parseInt(labNumber),
            seatNumber: parseInt(seatNumber),
            seatLabel: seat.seatLabel,
            date,
            startTime,
            duration: dur,
            isAnonymous: isAnonymous === true || isAnonymous === "true"
        });
        await reservation.save();

        await logActivity(req, "BOOKING", "SUCCESS", `User successfully booked Seat ${seat.seatLabel} for ${date} at ${startTime}`);

        try {
            const fullUser = await User.findById(req.session.user._id);
            const labContext = { building: lab.building || "Main Building", floor: lab.floor || "1st", room: `Lab ${labNumber}` };
            await sendConfirmationEmail(fullUser, reservation, labContext);
        } catch (emailErr) {
            console.log("Email failed to send, but reservation was saved:", emailErr);
        }

        res.json({ success: true, reservation });
    } catch (err) {
        console.error("createReservation error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// POST create walk-in reservation (admin ONLY — NOT Manager)
exports.createWalkInReservation = async (req, res) => {
    try {
        if (!req.session.user || !req.session.user.isAdmin) {
            await logActivity(req, "ACCESS", "FAILURE", "Unauthorized attempt to create walk-in reservation.");
            return res.status(403).json({ error: "Unauthorized" });
        }

        const { labNumber, seatNumber, date, startTime, duration,
                walkInFirstName, walkInLastName, walkInStudentId, walkInStudentEmail } = req.body;

        const lab = await Lab.findOne({ labNumber: parseInt(labNumber) });
        if (!lab) return res.status(404).json({ error: "Lab not found" });

        const seat = lab.seats.find(s => s.seatNumber === parseInt(seatNumber));
        if (!seat || seat.isUnderMaintenance) {
            await logActivity(req, "VALIDATION", "FAILURE", `Walk-in failed: Seat ${seatNumber} unavailable.`);
            return res.status(400).json({ error: "Seat unavailable" });
        }

        const dur = parseInt(duration);
        const startIdx = TIME_SLOTS.indexOf(startTime);
        if (startIdx < 0 || startIdx + dur > TIME_SLOTS.length || date < new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"})) return res.status(400).json({error:"Invalid booking window"});
        const todayManila = new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"});
        const maxDate = new Date(Date.parse(todayManila + "T00:00:00Z") + 7*86400000).toISOString().slice(0,10);
        if (date > maxDate || new Date(`${date}T${startTime}:00+08:00`) <= new Date()) return res.status(400).json({error:"Booking must start in the future within seven days"});
        const occupiedSlots = TIME_SLOTS.slice(startIdx, startIdx + dur);

        const allForSeat = await Reservation.find({
            lab: lab._id,
            seatNumber: parseInt(seatNumber),
            date,
            status: "confirmed"
        });

        for (const r of allForSeat) {
            const rStart = TIME_SLOTS.indexOf(r.startTime);
            const rSlots = TIME_SLOTS.slice(rStart, rStart + r.duration);
            if (occupiedSlots.some(s => rSlots.includes(s))) {
                await logActivity(req, "VALIDATION", "FAILURE", `Walk-in failed: Seat ${seatNumber} conflict.`);
                return res.status(400).json({ error: "Seat is already reserved for this time slot" });
            }
        }

        const adminUser = await User.findById(req.session.user._id);

        const reservation = new Reservation({
            user: adminUser._id,
            lab: lab._id,
            labNumber: parseInt(labNumber),
            seatNumber: parseInt(seatNumber),
            seatLabel: seat.seatLabel,
            date,
            startTime,
            duration: dur,
            isAnonymous: false,
            isWalkIn: true,
            walkInFirstName,
            walkInLastName,
            walkInStudentId,
            walkInStudentEmail
        });
        await reservation.save();

        await logActivity(req, "BOOKING", "SUCCESS", `Admin created WALK-IN for ${walkInFirstName} ${walkInLastName}`);

        const walkInUser = { email: walkInStudentEmail, fullName: `${walkInFirstName} ${walkInLastName}` };
        const labContext = { building: lab.building || "Main Building", floor: lab.floor || "1st", room: `Lab ${labNumber}` };
        await sendConfirmationEmail(walkInUser, reservation, labContext);

        res.json({ success: true, reservation });
    } catch (err) {
        console.error("createWalkInReservation error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// PATCH update a reservation (extend or shorten) — owner or ADMIN only
// (Managers should NOT extend/shorten other people's reservations)
exports.updateReservation = async (req, res) => {
    try {
        if (!req.session.user) return res.status(401).json({ error: "Not logged in" });

        const { id } = req.params;
        const { newDuration } = req.body;
        const reservation = await Reservation.findById(id);

        if (!reservation) return res.status(404).json({ error: "Reservation not found" });

        if (reservation.status !== "confirmed") return res.status(409).json({error:"Reservation is not confirmed"});
        const isOwner = reservation.user.toString() === req.session.user._id.toString();
        const isAdmin = req.session.user.isAdmin;

        // Access Control 
        if (!isOwner && !isAdmin) {
            await logActivity(req, "ACCESS", "FAILURE", `Unauthorized attempt to edit Reservation ${id}.`);
            return res.status(403).json({ error: "Forbidden" });
        }

        const now = new Date();
        const reservationDateTime = new Date(`${reservation.date}T${reservation.startTime}:00+08:00`);
        const diffMs = reservationDateTime - now;
        const diffMins = diffMs / 60000;

        if (diffMins <= 10) {
            await logActivity(req, "VALIDATION", "FAILURE", `Update failed: Reservation ${id} within 10 minutes.`);
            return res.status(400).json({ error: "Reservation is within 10 minutes. Only cancellation is allowed." });
        }

        const dur = parseInt(newDuration);
        if (dur < 1 || dur > 9) {
            await logActivity(req, "VALIDATION", "FAILURE", `Update failed: Invalid duration (${newDuration}).`);
            return res.status(400).json({ error: "Invalid duration" });
        }

        const startIdx = TIME_SLOTS.indexOf(reservation.startTime);
        if (startIdx < 0 || startIdx + dur > TIME_SLOTS.length) return res.status(400).json({error:"Invalid booking window"});
        const newSlots = TIME_SLOTS.slice(startIdx, startIdx + dur);

        const allForSeat = await Reservation.find({
            lab: reservation.lab,
            seatNumber: reservation.seatNumber,
            date: reservation.date,
            status: "confirmed",
            _id: { $ne: reservation._id }
        });

        for (const r of allForSeat) {
            const rStart = TIME_SLOTS.indexOf(r.startTime);
            const rSlots = TIME_SLOTS.slice(rStart, rStart + r.duration);
            if (newSlots.some(s => rSlots.includes(s))) {
                await logActivity(req, "VALIDATION", "FAILURE", `Update failed: Conflict for extended slot.`);
                return res.status(400).json({ error: "New time slot conflicts with an existing reservation" });
            }
        }

        reservation.duration = dur;
        await reservation.save();
        await logActivity(req, "BOOKING", "SUCCESS", `Reservation ${id} updated to duration ${dur}`);
        res.json({ success: true, reservation });
    } catch (err) {
        console.error("updateReservation error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// DELETE cancel a reservation — owner, admin, OR manager
exports.cancelReservation = async (req, res) => {
    try {
        if (!req.session.user) return res.status(401).json({ error: "Not logged in" });

        const { id } = req.params;
        const reservation = await Reservation.findById(id);
        if (!reservation) return res.status(404).json({ error: "Not found" });

        if (reservation.status !== "confirmed") return res.status(409).json({error:"Reservation is not confirmed"});
        const isOwner = reservation.user.toString() === req.session.user._id.toString();
        const isAdmin = req.session.user.isAdmin;
        const isManager = req.session.user.role === 'Manager';

        // --- 2.4.7 Access Control ---
        if (!isOwner && !isAdmin && !isManager) {
            await logActivity(req, "ACCESS", "FAILURE", `Unauthorized attempt to cancel Reservation ${id}.`);
            return res.status(403).json({ error: "Forbidden" });
        }

        reservation.status = "cancelled";
        await reservation.save();

        await logActivity(req, "BOOKING", "SUCCESS", `Reservation ${id} successfully cancelled by ${isManager ? 'Manager' : (isAdmin ? 'Admin' : 'Owner')}.`);
        res.json({ success: true });
    } catch (err) {
        console.error("cancelReservation error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// PATCH admin/manager edit reservation seat
exports.adminEditReservation = async (req, res) => {
    try {
        // Allow Admin OR Manager
        const isAdmin = req.session.user && req.session.user.isAdmin;
        const isManager = req.session.user && req.session.user.role === 'Manager';
        if (!isAdmin && !isManager) {
            await logActivity(req, "ACCESS", "FAILURE", `Unauthorized attempt to edit seat for Reservation ${req.params.id}.`);
            return res.status(403).json({ error: "Unauthorized" });
        }

        const { id } = req.params;
        const { newSeatNumber } = req.body;
        const reservation = await Reservation.findById(id).populate("lab");
        if (!reservation) return res.status(404).json({ error: "Not found" });

        if (reservation.status !== "confirmed") return res.status(409).json({error:"Reservation is not confirmed"});
        const lab = await Lab.findById(reservation.lab);
        if (!lab) return res.status(404).json({error:"Lab not found"});
        const newSeat = lab.seats.find(s => s.seatNumber === parseInt(newSeatNumber));
        if (!newSeat || newSeat.isUnderMaintenance) {
            await logActivity(req, "VALIDATION", "FAILURE", `Edit failed: New seat ${newSeatNumber} unavailable.`);
            return res.status(400).json({ error: "Seat unavailable" });
        }

        const startIdx = TIME_SLOTS.indexOf(reservation.startTime);
        const occupiedSlots = TIME_SLOTS.slice(startIdx, startIdx + reservation.duration);

        const allForNewSeat = await Reservation.find({
            lab: reservation.lab,
            seatNumber: parseInt(newSeatNumber),
            date: reservation.date,
            status: "confirmed",
            _id: { $ne: reservation._id }
        });

        for (const r of allForNewSeat) {
            const rStart = TIME_SLOTS.indexOf(r.startTime);
            const rSlots = TIME_SLOTS.slice(rStart, rStart + r.duration);
            if (occupiedSlots.some(s => rSlots.includes(s))) {
                await logActivity(req, "VALIDATION", "FAILURE", `Edit failed: Seat conflict for seat ${newSeatNumber}.`);
                return res.status(400).json({ error: "New seat conflicts with an existing reservation" });
            }
        }

        reservation.seatNumber = parseInt(newSeatNumber);
        reservation.seatLabel = newSeat.seatLabel;
        await reservation.save();

        const actor = isManager ? "Manager" : "Admin";
        await logActivity(req, "BOOKING", "SUCCESS", `${actor} moved Reservation ${id} to Seat ${newSeat.seatLabel}.`);
        res.json({ success: true, reservation });
    } catch (err) {
        console.error("adminEditReservation error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// PATCH toggle maintenance for a seat — ADMIN ONLY (Manager cannot)
exports.toggleMaintenance = async (req, res) => {
    try {
        if (!req.session.user || !req.session.user.isAdmin) {
            await logActivity(req, "ACCESS", "FAILURE", `Unauthorized attempt to toggle maintenance.`);
            return res.status(403).json({ error: "Unauthorized" });
        }

        const { labNumber, seatNumber } = req.body;
        const lab = await Lab.findOne({ labNumber: parseInt(labNumber) });
        if (!lab) return res.status(404).json({ error: "Lab not found" });

        const seat = lab.seats.find(s => s.seatNumber === parseInt(seatNumber));
        if (!seat) return res.status(404).json({ error: "Seat not found" });

        seat.isUnderMaintenance = !seat.isUnderMaintenance;
        await lab.save();

        const action = seat.isUnderMaintenance ? "put under maintenance" : "restored";
        await logActivity(req, "ADMIN", "SUCCESS", `Seat ${seat.seatLabel} in Lab ${labNumber} was ${action}.`);
        res.json({ success: true, isUnderMaintenance: seat.isUnderMaintenance });
    } catch (err) {
        console.error("toggleMaintenance error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// GET user's own reservations
exports.getMyReservations = async (req, res) => {
    try {
        if (!req.session.user) return res.status(401).json({ error: "Not logged in" });

        const reservations = await Reservation.find({
            user: req.session.user._id,
            status: "confirmed"
        }).sort({ date: 1, startTime: 1 });

        res.json(reservations);
    } catch (err) {
        console.error("getMyReservations error:", err);
        res.status(500).json({ error: "Server error" });
    }
};