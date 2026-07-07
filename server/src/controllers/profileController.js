const mongoose = require('mongoose');
const CandidateProfile = require('../models/CandidateProfile');
const Resume = require('../models/Resume');
const InterviewSession = require('../models/InterviewSession');
const Roadmap = require('../models/Roadmap');
const profileService = require('../services/profileService');
const recommendationService = require('../services/recommendationService');

const getProfile = async (req, res, next) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.json({
                success: true,
                data: {
                    targetRole: req.user.targetRole || '',
                    weakAreas: [],
                    strongAreas: [],
                    activeSkills: [],
                    progressHistory: []
                }
            });
        }

        const profile = await profileService.ensureProfile(req.user);
        const [latestResume, latestRoadmap, recentSessions] = await Promise.all([
            Resume.findOne({ userId: req.user.id }).sort({ createdAt: -1 }),
            Roadmap.findOne({ userId: req.user.id }).sort({ createdAt: -1 }),
            InterviewSession.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(5)
        ]);

        res.json({
            success: true,
            data: {
                ...profile.toObject(),
                latestResume,
                latestRoadmap,
                recentSessions,
                recommendations: recommendationService.build(profile, latestResume)
            }
        });
    } catch (error) {
        next(error);
    }
};

const getHistory = async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Math.min(Number(req.query.limit || 10), 50);
        const skip = (page - 1) * limit;

        if (mongoose.connection.readyState !== 1) {
            return res.json({ success: true, data: [], pagination: { page, limit, total: 0 } });
        }

        const [sessions, total] = await Promise.all([
            InterviewSession.find({ userId: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
            InterviewSession.countDocuments({ userId: req.user.id })
        ]);

        res.json({
            success: true,
            data: sessions,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getProfile, getHistory };
