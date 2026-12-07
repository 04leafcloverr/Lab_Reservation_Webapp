const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  idNumber: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  middleName: { type: String, default: "" },
  lastName: { type: String, required: true },
  college: { type: String, required: true },
  course: { type: String, required: true },
  courseCode: { type: String, default: "" },
  description: { type: String, default: "" },
  avatar: { type: String, default: null },
  
  // SECURITY & ROLE FIELDS 
  isAdmin: { type: Boolean, default: false }, // Admin
  // to distinguish Manager (Role A) from Staff (Role B):
  role: { type: String, enum: ['Student','Staff', 'Manager', 'Admin'], default: 'Student' }, 
  
  // Security fields for the checklist
  failed_login_attempts: { type: Number, default: 0 },
  account_locked_until: { type: Date, default: null }, // Fixed: Changed 'DateTime' to 'Date'
  last_login: { type: Date, default: null },           // Fixed: Added type
  password_changed_at: { type: Date, default: Date.now }, // Fixed: Added type

  passwordHistory: { type: [String], default: [] },
  
  // password question
  resetQuestion: { type: String, default: "" },
  resetAnswer: { type: String, default: "" },
  // UI preferences
  darkMode: { type: Boolean, default: false },
  isHidden: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
// Virtual for full name
userSchema.virtual("fullName").get(function() {
    return `${this.firstName} ${this.lastName}`;
});

// Virtual for initials
userSchema.virtual("initials").get(function() {
    return `${this.firstName.charAt(0)}${this.lastName.charAt(0)}`;
});

// Hash password before saving
userSchema.pre("save", async function() {
    // Hash password if it was modified
    if (this.isModified("password")) {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    }

    // Hash security answer if it was modified
    if (this.isModified("resetAnswer") && this.resetAnswer && !this.resetAnswer.startsWith('$2b$')) {
        const salt = await bcrypt.genSalt(10);
        this.resetAnswer = await bcrypt.hash(this.resetAnswer.toLowerCase().trim(), salt);
    }
});

// Method to compare password for login
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);