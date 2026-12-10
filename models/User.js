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
    isAdmin: { type: Boolean, default: false },
    darkMode: { type: Boolean, default: false },
    isHidden: { type: Boolean, default: false }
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
    if (!this.isModified("password")) return;

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare password for login
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);