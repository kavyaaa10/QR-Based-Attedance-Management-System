const mongoose = require("mongoose");

const qrSessionSchema = new mongoose.Schema({
    token: {
        type: String,
        required: true
    },

    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course",
        required: true
    },

    semester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Semester",
        required: true
    },

    subject: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
        required: true
    },

    expiresAt: {
        type: Date,
        required: true
    },

    // ✅ ADD THIS
    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

module.exports = mongoose.model("QrSession", qrSessionSchema);
