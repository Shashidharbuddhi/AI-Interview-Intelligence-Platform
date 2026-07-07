const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    sessionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InterviewSession',
        required: true
    },
    metrics: {
        overallScore: { type: Number, min: 0, max: 100, default: 0 },
        categoryScores: {
            technical: { type: Number, default: 0 },
            behavioral: { type: Number, default: 0 },
            systemDesign: { type: Number, default: 0 }
        },
        skillScores: {
            type: Map,
            of: Number,
            default: {}
        },
        timePerQuestion: { type: Number, default: 0 }, // avg seconds
        totalQuestions: { type: Number, default: 0 },
        answeredQuestions: { type: Number, default: 0 }
    },
    trends: [{
        date: { type: Date, default: Date.now },
        score: Number,
        _id: false
    }]
}, {
    timestamps: true
});

scoreSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Score', scoreSchema);
