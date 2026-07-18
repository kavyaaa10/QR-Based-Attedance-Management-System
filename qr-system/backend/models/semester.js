// models/Semester.js
const mongoose = require("mongoose");

const semesterSchema = new mongoose.Schema({
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course",
        required: true
    },
    name: { type: String, required: true } // Sem 1, Sem 2
});

module.exports = mongoose.model("Semester", semesterSchema);
