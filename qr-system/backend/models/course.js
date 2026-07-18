// models/Course.js
const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema({
    name: { type: String, required: true }, // BCA, BSc, MCA
});

module.exports = mongoose.model("Course", courseSchema);
