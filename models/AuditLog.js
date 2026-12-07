const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        // Keep these, but make username optional. 
        // Why? If someone fails to login, they don't have a username in the system yet!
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
        
        
        eventType: {
            type: String,
            required: true,
            enum: ['AUTH', 'ACCESS', 'VALIDATION', 'BOOKING', 'ADMIN'] // Helps with filtering
        },
        status: {
            type: String,
            required: true,
            enum: ['SUCCESS', 'FAILURE'] 
        },
        ipAddress: {
            type: String,
            required: true // Crucial for audit trails
        },
        
        // Your existing field
        activity: {
            type: String,
            required: true // e.g., "User booked Lab 1 Computer 5"
        }
    },
    {
        timestamps: true // This automatically gives you 'createdAt' (Timestamp)
    }
);

module.exports = mongoose.model("AuditLog", auditLogSchema);