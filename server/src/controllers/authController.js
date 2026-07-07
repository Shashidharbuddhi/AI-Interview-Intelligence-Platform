const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../config');

// In-memory store for when MongoDB is unavailable
const inMemoryUsers = [];
let useInMemory = false;

let UserModel;
try {
    UserModel = require('../models/User');
} catch (e) {
    console.warn('⚠️ Warning: Could not load User model, using in-memory mode.');
    useInMemory = true;
}

const buildAuthPayload = (user, token, refreshToken) => ({
    success: true,
    token,
    refreshToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, targetRole: user.targetRole }
});

const register = async (req, res, next) => {
    try {
        const { name, email, password, targetRole } = req.body;

        // Check if we have mongoose connection
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState !== 1) {
            // In-memory mode
            const existing = inMemoryUsers.find(u => u.email === email);
            if (existing) {
                return res.status(400).json({ success: false, message: 'Email already registered.' });
            }
            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(password, salt);
            const user = {
                _id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                name, email, password: hashedPassword, role: 'user',
                targetRole: targetRole || '', createdAt: new Date(), updatedAt: new Date()
            };
            inMemoryUsers.push(user);
            const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpire });
            const refreshToken = jwt.sign({ id: user._id, type: 'refresh' }, config.jwtSecret, { expiresIn: config.jwtRefreshExpire });
            return res.status(201).json(buildAuthPayload(user, token, refreshToken));
        }

        // MongoDB mode
        if (!UserModel) {
            throw new Error('Database model not loaded. Please check your connection.');
        }

        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'Email already registered.' });
        }

        const user = await UserModel.create({ name, email, password, targetRole });
        const token = user.generateToken();
        const refreshToken = user.generateRefreshToken();
        user.refreshToken = refreshToken;
        await user.save();

        res.status(201).json(buildAuthPayload(user, token, refreshToken));
    } catch (error) {
        console.error('Registration Error:', error);
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const mongoose = require('mongoose');
        if (mongoose.connection.readyState !== 1) {
            // In-memory mode
            const user = inMemoryUsers.find(u => u.email === email);
            if (!user) {
                return res.status(401).json({ success: false, message: 'Invalid email or password.' });
            }
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return res.status(401).json({ success: false, message: 'Invalid email or password.' });
            }
            const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpire });
            const refreshToken = jwt.sign({ id: user._id, type: 'refresh' }, config.jwtSecret, { expiresIn: config.jwtRefreshExpire });
            return res.json(buildAuthPayload(user, token, refreshToken));
        }

        // MongoDB mode
        const user = await UserModel.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        }

        const token = user.generateToken();
        const refreshToken = user.generateRefreshToken();
        user.refreshToken = refreshToken;
        await user.save();
        res.json(buildAuthPayload(user, token, refreshToken));
    } catch (error) {
        next(error);
    }
};

const refresh = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({ success: false, message: 'refreshToken is required.' });
        }

        const decoded = jwt.verify(refreshToken, config.jwtSecret);
        if (decoded.type !== 'refresh') {
            return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
        }

        if (require('mongoose').connection.readyState !== 1) {
            const user = inMemoryUsers.find((item) => item._id === decoded.id);
            if (!user) return res.status(401).json({ success: false, message: 'User not found.' });
            const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpire });
            return res.json(buildAuthPayload(user, token, refreshToken));
        }

        const user = await UserModel.findById(decoded.id).select('+refreshToken');
        if (!user || user.refreshToken !== refreshToken) {
            return res.status(401).json({ success: false, message: 'Refresh token mismatch.' });
        }
        const token = user.generateToken();
        res.json(buildAuthPayload(user, token, refreshToken));
    } catch (error) {
        next(error);
    }
};

const logout = async (req, res, next) => {
    try {
        if (require('mongoose').connection.readyState === 1) {
            await UserModel.findByIdAndUpdate(req.user.id, { refreshToken: '' });
        }
        res.json({ success: true, message: 'Logged out.' });
    } catch (error) {
        next(error);
    }
};

const getMe = async (req, res, next) => {
    try {
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState !== 1) {
            const user = inMemoryUsers.find(u => u._id === req.user.id);
            if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
            return res.json({
                success: true,
                user: { id: user._id, name: user.name, email: user.email, role: user.role, targetRole: user.targetRole }
            });
        }

        const user = await UserModel.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

        res.json({
            success: true,
            user: { id: user._id, name: user.name, email: user.email, role: user.role, targetRole: user.targetRole }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, refresh, logout, getMe, inMemoryUsers };
