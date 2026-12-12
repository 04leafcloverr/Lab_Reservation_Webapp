// Run this file ONCE to seed the database:
//   node models/seed.js

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

mongoose.connect("mongodb://127.0.0.1:27017/quicklab")
    .then(() => console.log("Connected to MongoDB for seeding..."))
    .catch(err => { console.error(err); process.exit(1); });

const User = require("./User");
const Lab = require("./Lab");
const Reservation = require("./Reservation");

const TIME_SLOTS = [
    "07:00","07:30","08:00","08:30","09:00","09:30",
    "10:00","10:30","11:00","11:30","12:00","12:30",
    "13:00","13:30","14:00","14:30","15:00"
];

function computeEndTime(startTime, duration) {
    const idx = TIME_SLOTS.indexOf(startTime);
    return TIME_SLOTS[Math.min(idx + duration - 1, TIME_SLOTS.length - 1)];
}

async function seed() {
    try {
        await User.deleteMany({});
        await Lab.deleteMany({});
        await Reservation.deleteMany({});
        console.log("Cleared existing data.");

        const hashedPw  = await bcrypt.hash("Password123", 10);
        const managerPw = await bcrypt.hash("manager123", 10);
        const adminPw   = await bcrypt.hash("admin123", 10);
        const hashedAnswer = await bcrypt.hash("whitey", 10);

        // USERS 
        const users = await User.insertMany([
            {
                idNumber: "12012345", email: "juan.delacruz@dlsu.edu.ph",
                password: hashedPw, firstName: "Juan", middleName: "Santos",
                lastName: "Dela Cruz", college: "College of Computer Studies",
                course: "Bachelor of Science in Computer Science", courseCode: "BS-CS",
                description: "CS student passionate about software development.", isAdmin: false,
                resetAnswer: hashedAnswer, resetQuestion: "What is the name of your first pet?"

            },
            {
                idNumber: "12012346", email: "maria.santos@dlsu.edu.ph",
                password: hashedPw, firstName: "Maria", middleName: "",
                lastName: "Santos", college: "College of Science",
                course: "Bachelor of Science in Biology", courseCode: "BS-BIO",
                description: "Biology major interested in bioinformatics.", isAdmin: false,
                resetAnswer: hashedAnswer, resetQuestion: "What is the name of your first pet?"
            },
            {
                idNumber: "12012347", email: "pedro.reyes@dlsu.edu.ph",
                password: hashedPw, firstName: "Pedro", middleName: "Garcia",
                lastName: "Reyes", college: "College of Engineering",
                course: "Bachelor of Science in Electronics Engineering", courseCode: "BS-ECE",
                description: "ECE student who loves robotics.", isAdmin: false
            },
            {
                idNumber: "12012348", email: "ana.garcia@dlsu.edu.ph",
                password: hashedPw, firstName: "Ana", middleName: "",
                lastName: "Garcia", college: "College of Business",
                course: "Bachelor of Science in Accountancy", courseCode: "BS-ACC",
                description: "Accountancy student, loves numbers.", isAdmin: false
            },
            {
                idNumber: "12012349", email: "carlos.mendoza@dlsu.edu.ph",
                password: hashedPw, firstName: "Carlos", middleName: "Lopez",
                lastName: "Mendoza", college: "College of Computer Studies",
                course: "Bachelor of Science in Information Technology", courseCode: "BS-IT",
                description: "IT student focused on cybersecurity.", isAdmin: false
            },
            {
                idNumber: "12012350", email: "sofia.lim@dlsu.edu.ph",
                password: hashedPw, firstName: "Sofia", middleName: "",
                lastName: "Lim", college: "College of Liberal Arts",
                course: "Bachelor of Arts in Communication", courseCode: "BA-COMM",
                description: "Communication student and aspiring journalist.", isAdmin: false,
                isHidden: true  // hidden profile
            },
            {
                idNumber: "12012351", email: "miguel.cruz@dlsu.edu.ph",
                password: hashedPw, firstName: "Miguel", middleName: "Jose",
                lastName: "Cruz", college: "College of Computer Studies",
                course: "Bachelor of Science in Computer Science", courseCode: "BS-CS",
                description: "Full-stack developer in training.", isAdmin: false
            },
            {
                idNumber: "12012352", email: "elena.torres@dlsu.edu.ph",
                password: hashedPw, firstName: "Elena", middleName: "",
                lastName: "Torres", college: "College of Science",
                course: "Bachelor of Science in Mathematics", courseCode: "BS-MATH",
                description: "Math major, data science enthusiast.", isAdmin: false
            },
            {
                idNumber: "12010001", email: "manager@dlsu.edu.ph",
                password: managerPw, firstName: "Quicklab", middleName: "",
                lastName: "Manager", college: "College of Computer Studies",
                course: "Lab Manager", courseCode: "Manager",
                description: "Lab manager for QuickLab.",
                isAdmin: false,
                role: "Manager"
            },
            {
                idNumber: "00000000", email: "quicklab_admin@dlsu.edu.ph",
                password: adminPw, firstName: "Quicklab", middleName: "",
                lastName: "Admin", college: "Administration",
                course: "Lab Technician", courseCode: "ADMIN",
                description: "QuickLab System Administrator.", isAdmin: true, role: "Admin"
            }
        ]);
        console.log(`Seeded ${users.length} users.`);

        // --- LABS (with some seats under maintenance) ---
        const labsData = [
            {
                labNumber: 1, labName: "Computer Laboratory 1",
                building: "Henry Sy Sr. Hall", floor: "2nd Floor", room: "Room 201",
                totalSeats: 12,
                seats: Array.from({ length: 12 }, (_, i) => ({
                    seatNumber: i + 1,
                    seatLabel: `A${String(i + 1).padStart(2, "0")}`,
                    isUnderMaintenance: [3, 9].includes(i + 1) // seats 3 and 9 under maintenance
                }))
            },
            {
                labNumber: 2, labName: "Computer Laboratory 2",
                building: "Henry Sy Sr. Hall", floor: "2nd Floor", room: "Room 202",
                totalSeats: 12,
                seats: Array.from({ length: 12 }, (_, i) => ({
                    seatNumber: i + 1,
                    seatLabel: `B${String(i + 1).padStart(2, "0")}`,
                    isUnderMaintenance: [6].includes(i + 1) // seat 6 under maintenance
                }))
            },
            {
                labNumber: 3, labName: "Computer Laboratory 3",
                building: "Henry Sy Sr. Hall", floor: "3rd Floor", room: "Room 301",
                totalSeats: 12,
                seats: Array.from({ length: 12 }, (_, i) => ({
                    seatNumber: i + 1,
                    seatLabel: `C${String(i + 1).padStart(2, "0")}`,
                    isUnderMaintenance: [12].includes(i + 1) // seat 12 under maintenance
                }))
            }
        ];
        const labs = await Lab.insertMany(labsData);
        console.log(`Seeded ${labs.length} labs.`);

        // --- RESERVATIONS ---
        const today = new Date().toISOString().split("T")[0];
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
        const dayAfter = new Date(Date.now() + 2 * 86400000).toISOString().split("T")[0];

        const lab1 = labs[0], lab2 = labs[1], lab3 = labs[2];
        const [juan, maria, pedro, ana, carlos, sofia, miguel, elena] = users;

        const reservations = [
            // === LAB 1 TODAY ===
            // Juan books 2 seats (normal)
            { user: juan._id, lab: lab1._id, labNumber: 1, seatNumber: 1, seatLabel: "A01", date: today, startTime: "07:30", duration: 4, isAnonymous: false, status: "confirmed" },
            { user: juan._id, lab: lab1._id, labNumber: 1, seatNumber: 2, seatLabel: "A02", date: today, startTime: "07:30", duration: 4, isAnonymous: false, status: "confirmed" },
            // Maria books a seat - anonymous
            { user: maria._id, lab: lab1._id, labNumber: 1, seatNumber: 4, seatLabel: "A04", date: today, startTime: "09:00", duration: 3, isAnonymous: true, status: "confirmed" },
            // Pedro books a seat
            { user: pedro._id, lab: lab1._id, labNumber: 1, seatNumber: 5, seatLabel: "A05", date: today, startTime: "10:00", duration: 4, isAnonymous: false, status: "confirmed" },
            // Carlos books 3 seats (long session)
            { user: carlos._id, lab: lab1._id, labNumber: 1, seatNumber: 6, seatLabel: "A06", date: today, startTime: "07:00", duration: 9, isAnonymous: false, status: "confirmed" },
            { user: carlos._id, lab: lab1._id, labNumber: 1, seatNumber: 7, seatLabel: "A07", date: today, startTime: "07:00", duration: 9, isAnonymous: false, status: "confirmed" },
            // Miguel - anonymous booking
            { user: miguel._id, lab: lab1._id, labNumber: 1, seatNumber: 8, seatLabel: "A08", date: today, startTime: "11:00", duration: 2, isAnonymous: true, status: "confirmed" },
            // Walk-in reservation (admin created)
            {
                user: users[8]._id, lab: lab1._id, labNumber: 1, seatNumber: 10, seatLabel: "A10", date: today,
                startTime: "13:00", duration: 3, isAnonymous: false, status: "confirmed",
                isWalkIn: true, walkInFirstName: "Roberto", walkInLastName: "Valdez",
                walkInStudentId: "12019999", walkInStudentEmail: "roberto.valdez@dlsu.edu.ph"
            },

            // === LAB 2 TODAY ===
            { user: ana._id, lab: lab2._id, labNumber: 2, seatNumber: 1, seatLabel: "B01", date: today, startTime: "08:00", duration: 4, isAnonymous: false, status: "confirmed" },
            { user: ana._id, lab: lab2._id, labNumber: 2, seatNumber: 2, seatLabel: "B02", date: today, startTime: "08:00", duration: 4, isAnonymous: false, status: "confirmed" },
            { user: elena._id, lab: lab2._id, labNumber: 2, seatNumber: 3, seatLabel: "B03", date: today, startTime: "09:00", duration: 6, isAnonymous: true, status: "confirmed" },
            { user: sofia._id, lab: lab2._id, labNumber: 2, seatNumber: 4, seatLabel: "B04", date: today, startTime: "07:00", duration: 3, isAnonymous: false, status: "confirmed" },
            { user: miguel._id, lab: lab2._id, labNumber: 2, seatNumber: 5, seatLabel: "B05", date: today, startTime: "12:00", duration: 4, isAnonymous: false, status: "confirmed" },
            { user: pedro._id, lab: lab2._id, labNumber: 2, seatNumber: 7, seatLabel: "B07", date: today, startTime: "10:00", duration: 2, isAnonymous: false, status: "confirmed" },
            // Walk-in at lab 2
            {
                user: users[8]._id, lab: lab2._id, labNumber: 2, seatNumber: 8, seatLabel: "B08", date: today,
                startTime: "14:00", duration: 2, isAnonymous: false, status: "confirmed",
                isWalkIn: true, walkInFirstName: "Carla", walkInLastName: "Magsino",
                walkInStudentId: "12018888", walkInStudentEmail: "carla.magsino@dlsu.edu.ph"
            },

            // === LAB 3 TODAY ===
            { user: juan._id, lab: lab3._id, labNumber: 3, seatNumber: 1, seatLabel: "C01", date: today, startTime: "07:00", duration: 3, isAnonymous: false, status: "confirmed" },
            { user: maria._id, lab: lab3._id, labNumber: 3, seatNumber: 2, seatLabel: "C02", date: today, startTime: "09:30", duration: 5, isAnonymous: false, status: "confirmed" },
            { user: carlos._id, lab: lab3._id, labNumber: 3, seatNumber: 3, seatLabel: "C03", date: today, startTime: "13:00", duration: 4, isAnonymous: true, status: "confirmed" },
            { user: elena._id, lab: lab3._id, labNumber: 3, seatNumber: 4, seatLabel: "C04", date: today, startTime: "07:30", duration: 6, isAnonymous: false, status: "confirmed" },
            { user: sofia._id, lab: lab3._id, labNumber: 3, seatNumber: 5, seatLabel: "C05", date: today, startTime: "10:00", duration: 3, isAnonymous: false, status: "confirmed" },

            // === TOMORROW ===
            { user: juan._id, lab: lab1._id, labNumber: 1, seatNumber: 1, seatLabel: "A01", date: tomorrow, startTime: "07:00", duration: 4, isAnonymous: false, status: "confirmed" },
            { user: maria._id, lab: lab2._id, labNumber: 2, seatNumber: 1, seatLabel: "B01", date: tomorrow, startTime: "09:00", duration: 6, isAnonymous: true, status: "confirmed" },
            { user: pedro._id, lab: lab3._id, labNumber: 3, seatNumber: 7, seatLabel: "C07", date: tomorrow, startTime: "13:00", duration: 3, isAnonymous: false, status: "confirmed" },
            { user: ana._id, lab: lab1._id, labNumber: 1, seatNumber: 4, seatLabel: "A04", date: tomorrow, startTime: "11:00", duration: 4, isAnonymous: false, status: "confirmed" },
        ];

        // Compute endTime for each
        const withEndTime = reservations.map(r => ({
            ...r,
            endTime: computeEndTime(r.startTime, r.duration)
        }));

        const saved = await Reservation.insertMany(withEndTime);
        console.log(`Seeded ${saved.length} reservations.`);

        console.log("\n=== SEED COMPLETE ===");
        console.log("Login credentials:");
        console.log("  Student: 12012345 / Password123  (Juan Dela Cruz)");
        console.log("  Student: 12012346 / Password123  (Maria Santos)");
        console.log("  Student: 12012347 / Password123  (Pedro Reyes)");
        console.log("  Student: 12012350 / Password123  (Sofia Lim - hidden profile)");
        console.log("  Admin:   00000000 / admin123");
        console.log("  Manager: 12010001 / manager123");
        console.log("\nMaintenance seats:");
        console.log("  Lab 1: Seats A03, A09");
        console.log("  Lab 2: Seat B06");
        console.log("  Lab 3: Seat C12");
        process.exit(0);
    } catch (err) {
        console.error("Seed error:", err);
        process.exit(1);
    }
}

seed();
