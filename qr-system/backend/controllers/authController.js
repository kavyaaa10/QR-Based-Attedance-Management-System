const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = "secret123";

exports.register = async (req, res) => {
    const { username, email, password, mobile, role, enrollment, semester, course } = req.body;
    try {
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: "User already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        user = new User({
   username,
   email,
   password: hashedPassword,
   mobile,
   role,
   enrollment: role === "student" ? enrollment : undefined,
   semester: role === "student" ? semester : undefined,
     course: role === "student" ? course : undefined
});

        await user.save();

        res.status(201).json({ msg: "User registered successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

        await User.findByIdAndUpdate(user._id, {
            lastLogin: new Date()
        });

        const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "1d" });
        res.json({ token, role: user.role });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
};

exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate("semester", "name")
            .populate("course", "name")
            .select("username enrollment semester course");

        if (!user) {
            return res.status(404).json({ msg: "User not found" });
        }

        res.json(user);

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

