const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
    name: { type: String, required: true },
    confidence: { type: Number, min: 0, max: 1, default: 0 },
    category: {
        type: String,
        enum: ['language', 'framework', 'tool', 'database', 'cloud', 'soft_skill', 'methodology', 'other'],
        default: 'other'
    }
}, { _id: false });

const resumeSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    fileName: {
        type: String,
        default: 'resume.txt'
    },
    sourceType: {
        type: String,
        enum: ['text', 'pdf'],
        default: 'text'
    },
    rawText: {
        type: String,
        required: [true, 'Resume text is required']
    },
    extractedSkills: [skillSchema],
    analysisSummary: {
        type: String,
        default: ''
    },
    semanticClusters: [{
        anchor: String,
        relatedSkills: [String],
        score: Number,
        _id: false
    }],
    resumeScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    skillGapAnalysis: {
        matchedSkills: [String],
        missingSkills: [String],
        strongSkills: [String],
        suggestedImprovements: [String],
        overallMatch: { type: Number, min: 0, max: 100, default: 0 }
    },
    targetRole: {
        type: String,
        default: ''
    },
    analyzedAt: Date,
    parsedDocument: {
        fileName: String,
        pageCount: Number,
        textLength: Number,
        extractedTextPreview: String
    }
}, {
    timestamps: true
});

resumeSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
