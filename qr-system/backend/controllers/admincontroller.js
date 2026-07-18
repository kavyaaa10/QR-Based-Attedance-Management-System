const User = require("../models/User");
const Attendance = require("../models/Attendance");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const JWT_SECRET = "secret123";


// ================= ADMIN LOGIN =================
exports.loginAdmin = async (req, res) => {
    const { email, password } = req.body;

    if (email === "admin@gmail.com" && password === "123456") {
        const token = jwt.sign({ role: "admin" }, JWT_SECRET);
        return res.json({ token });
    }

    res.status(401).json({ message: "Invalid admin credentials" });
};


// ================= GET USERS =================
exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


// ================= ADD USER =================
exports.addUser = async (req, res) => {
    try {
        const {
            username,
            email,
            password,
            role,
            mobile,
            enrollment,
            semester,
            course
        } = req.body;

        if (!username || !email || !password || !role || !mobile) {
            return res.status(400).json({ message: "All fields required" });
        }

        const existing = await User.findOne({ email });
        if (existing)
            return res.status(400).json({ message: "Email already exists" });

        const hashed = await bcrypt.hash(password, 10);

        const userData = {
            username,
            email,
            password: hashed,
            role,
            mobile
        };

        if (role === "student") {
            if (!enrollment || !semester) {
                return res.status(400).json({
                    message: "Enrollment & Semester required"
                });
            }
            userData.enrollment = enrollment;
             userData.course = course;
            userData.semester = semester;
        }

        const user = new User(userData);
        await user.save();

        res.json({ message: "User added successfully" });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


// ================= DELETE USER =================
exports.deleteUser = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: "User deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ================= GET SINGLE USER =================
exports.getUserById = async (req, res) => {
    const { id } = req.params;
    try {
        const user = await User.findById(id).select("-password").lean();
        if (!user) return res.status(404).json({ message: "User not found" });

        // Optionally, attach attendance or last login if tracked
        // Example:
        // user.attendance = await Attendance.find({ student: id });
        // user.lastLogin = await LoginHistory.findOne({ user: id }).sort({ date: -1 });

        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

// ================= ADMIN VIEW ATTENDANCE =================
exports.getAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find()
      .populate("student")
      .populate("subject")   // 🔥 VERY IMPORTANT
      .populate("course")
      .populate("semester");

    res.json(attendance);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to load attendance" });
  }
};