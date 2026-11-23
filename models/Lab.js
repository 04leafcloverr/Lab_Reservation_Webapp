const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema({
    seatNumber: { type: Number, required: true },
    seatLabel: { type: String, required: true },
    isUnderMaintenance: { type: Boolean, default: false }
});

const labSchema = new mongoose.Schema({
    labNumber: { type: Number, required: true, unique: true },
    labName: { type: String, required: true },
    building: { type: String, default: "" },
    floor: { type: String, default: "" },
    room: { type: String, default: "" },
    totalSeats: { type: Number, required: true, default: 12 },
    seats: [seatSchema]
});

module.exports = mongoose.model("Lab", labSchema);
