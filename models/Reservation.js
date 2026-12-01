const mongoose = require("mongoose");
 
const TIME_SLOTS = [
    "07:00","07:30","08:00","08:30","09:00","09:30",
    "10:00","10:30","11:00","11:30","12:00","12:30",
    "13:00","13:30","14:00","14:30","15:00"
];
 
const reservationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    lab: { type: mongoose.Schema.Types.ObjectId, ref: "Lab", required: true },
    labNumber: { type: Number, required: true },
    seatNumber: { type: Number, required: true },
    seatLabel: { type: String, required: true },
    date: { type: String, required: true },   // YYYY-MM-DD
    startTime: { type: String, required: true, enum: TIME_SLOTS },
    duration: { type: Number, required: true, min: 1, max: 9 },
    endTime: { type: String },
    isAnonymous: { type: Boolean, default: false },
    status: { type: String, enum: ["confirmed", "cancelled", "completed"], default: "confirmed" },
    // Walk-in fields (admin created)
    isWalkIn: { type: Boolean, default: false },
    walkInFirstName: { type: String, default: "" },
    walkInLastName: { type: String, default: "" },
    walkInStudentId: { type: String, default: "" },
    walkInStudentEmail: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});
 
// Auto-compute endTime before saving
// removed (next) since newer mongoose version kindof mix things up automatically
reservationSchema.pre("save", function () { 
    const startIdx = TIME_SLOTS.indexOf(this.startTime);
    const endIdx = startIdx + this.duration - 1;
    this.endTime = TIME_SLOTS[Math.min(endIdx, TIME_SLOTS.length - 1)];
    
});
 
reservationSchema.set("toJSON", { virtuals: true });
reservationSchema.set("toObject", { virtuals: true });
 
module.exports = mongoose.model("Reservation", reservationSchema);
module.exports.TIME_SLOTS = TIME_SLOTS;
