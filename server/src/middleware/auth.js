const jwt = require('jsonwebtoken');
const config = require('../config');

// In-memory user store for when MongoDB is unavailable
const inMemoryUsers = new Map();

const auth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, config.jwtSecret);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ success: false, message: 'Token expired. Please login again.' });
        }
        return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
};

const authorize = (...roles) => (req, res, next) => {
    if (!req.user || (roles.length && !roles.includes(req.user.role))) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    return next();
};

module.exports = { auth, protect: auth, adminOnly: authorize('admin'), authorize, inMemoryUsers };
