const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters'],
        select: false
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    targetRole: {
        type: String,
        default: ''
    },
    avatar: {
        type: String,
        default: ''
    },
    // New fields for Elite V2
    skillProfile: [{
        skillName: String,
        proficiency: Number // 0 to 1
    }],
    activeRoadmap: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Roadmap'
    },
    refreshToken: {
        type: String,
        select: false,
        default: ''
    }
}, {
    timestamps: true

});

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT
userSchema.methods.generateToken = function () {
    return jwt.sign(
        { id: this._id, email: this.email, role: this.role },
        config.jwtSecret,
        { expiresIn: config.jwtExpire }
    );
};

userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        { id: this._id, type: 'refresh' },
        config.jwtSecret,
        { expiresIn: config.jwtRefreshExpire }
    );
};

module.exports = mongoose.model('User', userSchema);
