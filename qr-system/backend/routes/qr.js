const express = require("express");
const router = express.Router();

const {
    generateQr,
    verifyQr,
    viewAttendance,
    getTeacherSubjects,
    getStudentAttendanceCalendar   // NEW
} = require("../controllers/QrController");

const {
    verifyToken,
    onlyTeacher,
    onlyStudent
} = require("../middleware/auth");

// Teacher generates QR
router.post("/generate", verifyToken, onlyTeacher, generateQr);

// Student scans QR
router.post("/scan", verifyToken, onlyStudent, verifyQr);

// Teacher views attendance
router.get("/attendance", verifyToken, onlyTeacher, viewAttendance);

// Teacher subjects
router.get("/teacher/subjects", verifyToken, onlyTeacher, getTeacherSubjects);

// ⭐ IMPORTANT: Student attendance calendar
router.get(
    "/student/attendance-calendar",
    verifyToken,
    onlyStudent,
    getStudentAttendanceCalendar
);

module.exports = router;