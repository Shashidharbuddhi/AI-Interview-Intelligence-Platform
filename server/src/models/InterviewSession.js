const mongoose = require('mongoose');

const evaluationSchema = new mongoose.Schema({
    score: { type: Number, min: 0, max: 100, default: 0 },
    relevance: { type: Number, min: 0, max: 100, default: 0 },
    completeness: { type: Number, min: 0, max: 100, default: 0 },
    technicalAccuracy: { type: Number, min: 0, max: 100, default: 0 },
    communication: { type: Number, min: 0, max: 100, default: 0 },
    confidence: { type: Number, min: 0, max: 100, default: 0 },
    feedback: { type: String, default: '' },
    strengths: [String],
    improvements: [String],
    missingConcepts: [String],
    modelAnswer: { type: String, default: '' },
    recommendedResources: [{
        title: String,
        type: String,
        url: String,
        _id: false
    }]
}, { _id: false });

const questionSchema = new mongoose.Schema({
    questionId: { type: String, required: true },
    text: { type: String, required: true },
    category: {
        type: String,
        enum: ['technical', 'behavioral', 'system_design', 'hr', 'managerial', 'coding', 'follow_up'],
        default: 'technical'
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    expectedTopics: [String],
    skills: [String],
    reason: { type: String, default: '' },
    userAnswer: { type: String, default: '' },
    evaluation: evaluationSchema,
    answeredAt: Date
}, { _id: false });

const interviewSessionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    resumeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resume'
    },
    targetRole: {
        type: String,
        required: [true, 'Target role is required']
    },
    status: {
        type: String,
        enum: ['in_progress', 'completed', 'abandoned'],
        default: 'in_progress'
    },
    questions: [questionSchema],
    currentQuestionIndex: {
        type: Number,
        default: 0
    },
    overallScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    adaptiveDifficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    focusAreas: [String],
    duration: {
        type: Number, // in seconds
        default: 0
    },
    startedAt: {
        type: Date,
        default: Date.now
    },
    completedAt: Date
}, {
    timestamps: true
});

interviewSessionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
