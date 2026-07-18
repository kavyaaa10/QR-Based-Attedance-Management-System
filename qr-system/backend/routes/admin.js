const express = require("express");
const router = express.Router();

const adminController = require("../controllers/admincontroller");
const { verifyToken } = require("../middleware/auth");
const Attendance = require("../models/Attendance");
const User = require("../models/User");

router.post("/login", adminController.loginAdmin);

router.get("/users", verifyToken, adminController.getUsers);
router.post("/users", verifyToken, adminController.addUser);
router.delete("/users/:id", verifyToken, adminController.deleteUser);
router.get("/users/:id", verifyToken, adminController.getUserById);

router.get("/attendance", verifyToken, async (req, res) => {
    try {

        const attendance = await Attendance.find()
        .populate({
            path: "student",
            select: "username email enrollment mobile course semester",
            populate: [
                { path: "course", select: "name" },
                { path: "semester", select: "name" }
            ]
        })
        .populate("subject", "name")
        .sort({ scannedAt: -1 });

        res.json(attendance);   // ← THIS WAS MISSING

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
});


router.get("/analytics", verifyToken, async (req, res) => {
try {

const totalStudents = await User.countDocuments({ role: "student" });
const totalTeachers = await User.countDocuments({ role: "teacher" });
const totalClasses = await Attendance.countDocuments();

console.log("Students:", totalStudents);
console.log("Teachers:", totalTeachers);
console.log("Classes:", totalClasses);

res.json({
totalStudents,
totalTeachers,
totalClasses
});

} catch (error) {
console.error(error);
res.status(500).json({ msg: "Error fetching analytics" });
}
});
module.exports = router;