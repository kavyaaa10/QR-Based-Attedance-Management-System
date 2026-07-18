const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
    // Student who scanned the QR
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Teacher who generated the QR
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Subject for which attendance is marked
    subject: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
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


    // QR session used to mark attendance
    qrSession: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "QrSession",
        required: true
    },

    // Scan time
    scannedAt: {
        type: Date,
        default: Date.now
    }
});

/**
 * Prevent duplicate attendance:
 * One student can mark attendance only once per QR session
 */
attendanceSchema.index(
    { student: 1, qrSession: 1 },
    { unique: true }
);

module.exports = mongoose.model("Attendance", attendanceSchema);
