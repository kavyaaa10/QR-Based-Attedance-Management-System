const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        validate: {
            validator: function(value) {
                if (this.role === 'student') {
                    return /^[a-zA-Z]+_[a-zA-Z0-9]+$/.test(value);
                } else if (this.role === 'teacher') {
                    return /^[A-Z][a-zA-Z]*\s[A-Z][a-zA-Z]*$/.test(value);
                }
                return false;
            },
            message: props => `${props.value} is not a valid username for role ${props.instance.role}`
        }
    },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    mobile: { type: String, required: true },
    role: { type: String, enum: ['teacher', 'student'], required: true },

    // 🔽 NEW FIELDS 🔽

    course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    required: function () {
        return this.role === "student";
    }
},

semester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Semester",
    required: function () {
        return this.role === "student";
    }
},

enrollment: {
    type: String,
    sparse: true
},


    // For teachers
    subjects: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
    }],
    
    lastAttendanceAlert: {
        type: Date,
        default: null
    },
    
    lastLogin: {
    type: Date,
    default: null
}

}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
