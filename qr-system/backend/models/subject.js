// models/Subject.js
const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema({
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

    name: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model("Subject", subjectSchema);
