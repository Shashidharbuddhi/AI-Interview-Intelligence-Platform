const mongoose = require('mongoose');

const trackedSkillSchema = new mongoose.Schema({
    name: { type: String, required: true },
    category: { type: String, default: 'other' },
    level: { type: Number, min: 0, max: 100, default: 50 },
    evidenceCount: { type: Number, min: 0, default: 0 },
    lastSeenAt: { type: Date, default: Date.now }
}, { _id: false });

const progressPointSchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    resumeScore: { type: Number, min: 0, max: 100, default: 0 },
    atsMatchScore: { type: Number, min: 0, max: 100, default: 0 },
    interviewReadiness: { type: Number, min: 0, max: 100, default: 0 },
    completedTopics: { type: Number, min: 0, default: 0 },
    streak: { type: Number, min: 0, default: 0 }
}, { _id: false });

const candidateProfileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true,
        index: true
    },
    targetRole: { type: String, default: '' },
    targetCompany: { type: String, default: '' },
    uploadedResumes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resume'
    }],
    interviewSessions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InterviewSession'
    }],
    analyzedJobDescriptions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'JobDescription'
    }],
    strongAreas: [String],
    weakAreas: [String],
    completedLearningTopics: [String],
    activeSkills: [trackedSkillSchema],
    progressHistory: [progressPointSchema],
    lastResumeScore: { type: Number, min: 0, max: 100, default: 0 },
    lastAtsMatchScore: { type: Number, min: 0, max: 100, default: 0 },
    interviewReadinessScore: { type: Number, min: 0, max: 100, default: 0 },
    learningStreak: { type: Number, min: 0, default: 0 },
    upcomingGoals: [String],
    metadata: {
        preferredInterviewTypes: [String],
        lastPracticedTopics: [String]
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('CandidateProfile', candidateProfileSchema);
