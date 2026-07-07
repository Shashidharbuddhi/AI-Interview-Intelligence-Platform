const mongoose = require('mongoose');
const Roadmap = require('../models/Roadmap');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const aiService = require('../services/aiService');

const generateRoadmap = async (req, res, next) => {
    try {
        const { targetRole, missingSkills, targetCompany } = req.body;
        const userId = req.user.id;

        if (!targetRole) {
            return res.status(400).json({ success: false, message: 'targetRole is required' });
        }

        // 1. Call Python AI Service
        const profile = mongoose.connection.readyState === 1 ? await CandidateProfile.findOne({ userId }) : null;
        const dynamicMissingSkills = missingSkills || profile?.weakAreas || [];
        const roadmapPlan = await aiService.generateRoadmap(targetRole, dynamicMissingSkills);

        // 2. Save to DB
        if (mongoose.connection.readyState === 1) {
            const newRoadmap = await Roadmap.create({
                userId,
                targetRole,
                overallGoal: roadmapPlan.overallGoal,
                sourceSignals: {
                    missingSkills: dynamicMissingSkills,
                    weakAreas: profile?.weakAreas || [],
                    targetCompany: targetCompany || profile?.targetCompany || ''
                },
                progressPercent: 0,
                version: (await Roadmap.countDocuments({ userId })) + 1,
                weeklyModules: roadmapPlan.weeklyModules
            });

            // Set as active
            await User.findByIdAndUpdate(userId, { activeRoadmap: newRoadmap._id });

            return res.status(201).json({ success: true, data: newRoadmap });
        }

        // Return without saving (fallback)
        res.status(201).json({ success: true, data: { ...roadmapPlan, _id: 'temp-id', targetRole } });

    } catch (error) {
        next(error);
    }
};

const getActiveRoadmap = async (req, res, next) => {
    try {
        const userId = req.user.id;

        if (mongoose.connection.readyState === 1) {
            const user = await User.findById(userId).populate('activeRoadmap');
            if (user && user.activeRoadmap) {
                return res.json({ success: true, data: user.activeRoadmap });
            }
            return res.status(404).json({ success: false, message: 'No active roadmap found' });
        }

        res.status(404).json({ success: false, message: 'No active roadmap found (offline mode)' });
    } catch (error) {
        next(error);
    }
};

// Update module status
const updateModuleStatus = async (req, res, next) => {
    try {
        const { roadmapId, moduleId } = req.params;
        const { status } = req.body;

        if (mongoose.connection.readyState === 1) {
            const roadmap = await Roadmap.findOne({ _id: roadmapId, userId: req.user.id });
            if (!roadmap) return res.status(404).json({ success: false, message: 'Roadmap not found' });

            const moduleDoc = roadmap.weeklyModules.id(moduleId);
            if (!moduleDoc) return res.status(404).json({ success: false, message: 'Module not found' });

            moduleDoc.status = status;
            const completed = roadmap.weeklyModules.filter((item) => item.status === 'completed').length;
            roadmap.progressPercent = Math.round((completed / Math.max(roadmap.weeklyModules.length, 1)) * 100);
            await roadmap.save();

            return res.json({ success: true, data: roadmap });
        }

        res.status(400).json({ success: false, message: 'Cannot update in offline mode' });
    } catch (error) {
        next(error);
    }
}

module.exports = { generateRoadmap, getActiveRoadmap, updateModuleStatus };
