// Creation of audit log in mongoose

const mongoose = require("mongoose");
const auditLogSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: false, 
            default: "Unknown/Guest" 
        },
        userRole: {
            type: String,
            required: false,
            default: "Guest"
        },

      // type of event the user will do
        eventType: {
            type: String,
            required: true,
            enum: ['AUTH', 'ACCESS', 'VALIDATION', 'BOOKING', 'ADMIN'] // Helps with filtering
        },
        status: {
            type: String,
            required: true,
            enum: ['SUCCESS', 'FAILURE'] // Crucial for Checklist 2.4.3
        },
        ipAddress: {
            type: String,
            required: true // for audit trailing
        },
        
        // specific type of activity that the user/admin will do
        activity: {
            type: String,
            required: true // e.g., "User booked Lab 1 Computer 5"
        }
    },
    {
        timestamps: true // gives 'createdAt' (Timestamp)
    }
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
