const jwt = require("jsonwebtoken");
const JWT_SECRET = "secret123";

exports.verifyToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];

    if (!authHeader) return res.status(403).json({ msg: "Token required" });

    // Remove "Bearer " prefix
    const token = authHeader.split(" ")[1]; 

    if (!token) return res.status(403).json({ msg: "Token malformed" });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // attach payload to req
        next();
    } catch (err) {
        return res.status(401).json({ msg: "Invalid token" });
    }
};


// Allow only teacher
exports.onlyTeacher = (req, res, next) => {
    if (req.user.role !== "teacher") {
        return res.status(403).json({ msg: "Only teacher can generate QR" });
    }
    next();
};


exports.onlyStudent = (req, res, next) => {
    if (req.user.role !== "student") {
        return res.status(403).json({ msg: "Student only access" });
    }
    next();
};
