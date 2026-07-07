const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./src/config');

// Routes
const authRoutes = require('./src/routes/auth');
const resumeRoutes = require('./src/routes/resume');
const interviewRoutes = require('./src/routes/interview');
const analyticsRoutes = require('./src/routes/analytics');

// Middleware
const { errorHandler, notFound } = require('./src/middleware/errorHandler');

const app = express();

// Security
app.use(helmet());
app.use(cors({ origin: config.corsOrigins, credentials: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200,
    message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (config.nodeEnv === 'development') {
    app.use(morgan('dev'));
}

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'AI Interview Platform API is running',
        environment: config.nodeEnv,
        timestamp: new Date().toISOString()
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/roadmap', require('./src/routes/roadmap'));
app.use('/api/profile', require('./src/routes/profile'));

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
