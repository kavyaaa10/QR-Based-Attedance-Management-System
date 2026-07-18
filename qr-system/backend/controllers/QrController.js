const crypto = require("crypto");
const QrSession = require("../models/QrSession");
const Attendance = require("../models/Attendance");
const Subject = require("../models/subject");
const Semester = require("../models/semester");
const Course = require("../models/course");
const User = require("../models/User");
const sendSMS = require("../utils/sendSMS");
const QRCode = require("qrcode");

/* ------------------ TEACHER DASHBOARD: GET SUBJECTS ------------------ */
exports.getTeacherSubjects = async (req, res) => {
    try {
        const subjects = await Subject.find()
            .populate({
                path: "semester",
                select: "name course",
                populate: { path: "course", select: "name" }
            });

        const subjectList = subjects.map(sub => ({
            _id: sub._id,
            name: `${sub.name} (${sub.semester.name} - ${sub.semester.course.name})`
        }));

        res.json(subjectList);
    } catch (err) {
        console.error("Failed to load subjects:", err);
        res.status(500).json({ msg: "Failed to load subjects" });
    }
};

/* ------------------ GENERATE QR (Teacher) ------------------ */
exports.generateQr = async (req, res) => {
    try {
        const teacherId = req.user.id;
        const { subject } = req.body;

        if (!subject) {
            return res.status(400).json({ msg: "Subject ID required" });
        }

        const sub = await Subject.findById(subject)
            .populate({ path: "semester", populate: { path: "course" } });

        if (!sub) {
            return res.status(404).json({ msg: "Subject not found" });
        }

        const token = crypto.randomBytes(20).toString("hex");
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await QrSession.create({
            token,
            teacher: teacherId,
            course: sub.semester.course._id,
            semester: sub.semester._id,
            subject: sub._id,
            expiresAt
        });

        const qrImage = await QRCode.toDataURL(token);

        res.json({
            qrImage,
            expiresAt,
            subject: sub.name
        });

    } catch (err) {
        console.error("QR generation failed:", err);
        res.status(500).json({ msg: "QR generation failed" });
    }
};

/* ------------------ VERIFY QR & MARK ATTENDANCE ------------------ */
exports.verifyQr = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({ msg: "Only students allowed" });
        }

        const studentId = req.user.id;
        const { qrToken } = req.body;

        const session = await QrSession.findOne({
            token: qrToken,
            isActive: true
        });


        if (!session) {
            return res.status(400).json({ msg: "Invalid QR" });
        }

        // GET STUDENT
const student = await User.findById(studentId);

// CHECK COURSE + SEMESTER
if (
    student.course.toString() !== session.course.toString() ||
    student.semester.toString() !== session.semester.toString()
) {
    return res.status(403).json({
        msg: "You cannot mark attendance for this class"
    });
}

        if (session.expiresAt < new Date()) {
            session.isActive = false;
            await session.save();
            return res.status(400).json({ msg: "QR expired" });
        }

        const alreadyMarked = await Attendance.findOne({
            student: studentId,
            qrSession: session._id
        });

        if (alreadyMarked) {
            return res.status(400).json({ msg: "Attendance already marked" });
        }

        // ---------------- MARK ATTENDANCE ----------------
        await Attendance.create({
            student: studentId,
            teacher: session.teacher,
            course: session.course,
            semester: session.semester,
            subject: session.subject,
            qrSession: session._id,
            scannedAt: new Date()
        });


        /* ================= STEP 6: AUTO CALCULATE ATTENDANCE (LAST 10 DAYS) ================= */

const tenDaysAgo = new Date();
tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);

// 1️⃣ Total classes conducted (QR sessions)
const totalClasses = await QrSession.countDocuments({
    subject: session.subject,
    teacher: session.teacher,
    createdAt: { $gte: tenDaysAgo }
});

// 2️⃣ Classes student attended
const presentClasses = await Attendance.countDocuments({
    student: studentId,
    subject: session.subject,
    scannedAt: { $gte: tenDaysAgo }
});

// ⚠️ Safety check (avoid divide by zero)
let percentage = 100;
if (totalClasses > 0) {
    percentage = (presentClasses / totalClasses) * 100;
}


        /* ================= STEP 7: SEND SMS (ONCE EVERY 10 DAYS) ================= */

        if (percentage < 50) {
            const student = await User.findById(studentId);

            if (student && student.mobile) {
                const now = new Date();
                const lastAlert = student.lastAttendanceAlert;

                let sendAlert = false;

                if (!lastAlert) {
                    sendAlert = true;
                } else {
                    const diffDays =
                        (now - new Date(lastAlert)) / (1000 * 60 * 60 * 24);

                    if (diffDays === 0) {
                        sendAlert = true;
                    }
                }

                if (sendAlert) {
                    const message = `⚠️ Attendance Alert!
Hi ${student.username},
Your attendance is ${percentage.toFixed(2)}%.
Please maintain minimum 75% attendance.`;

                    try {
                        await sendSMS(student.mobile, message);
                        student.lastAttendanceAlert = now;
                        await student.save();
                        console.log("✅ SMS SENT");
                    } catch (err) {
                        console.error("❌ SMS FAILED:", err.message);
                    }
                }
            }
        }

        res.json({
            msg: "Attendance marked successfully ✅",
            attendance: percentage.toFixed(2) + "%"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "QR scan failed" });
    }
};

/* ------------------ VIEW ATTENDANCE (Teacher) ------------------ */
exports.viewAttendance = async (req, res) => {
    try {
        const teacherId = req.user.id;

        const records = await Attendance.find({ teacher: teacherId })
    .populate({
        path: "student",
        select: "username email enrollment semester course",
        populate: [
            { path: "semester", select: "name" },
            { path: "course", select: "name" }
        ]
    })
    .populate("subject", "name")
    .sort({ scannedAt: -1 });

        res.json(records);

    } catch (err) {
        console.error("Failed to fetch attendance:", err);
        res.status(500).json({ msg: "Failed to fetch attendance" });
    }
};

exports.getStudentAttendanceCalendar = async (req, res) => {
  try {

    const studentId = req.user.id;

    const student = await User.findById(studentId);

    const sessions = await QrSession.find({
        course: student.course
    }).populate("subject");

    const records = await Attendance.find({ student: studentId });

    let events = [];

    sessions.forEach(session => {

        const attended = records.find(r =>
            r.qrSession.toString() === session._id.toString()
        );

        if (attended) {
            events.push({
                title: session.subject.name + " - Present",
                start: session.createdAt,
                color: "green"
            });
        } else {
            events.push({
                title: session.subject.name + " - Absent",
                start: session.createdAt,
                color: "red"
            });
        }

    });

    res.json(events);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};