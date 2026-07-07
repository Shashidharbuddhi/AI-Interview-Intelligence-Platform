const mongoose = require('mongoose');

const jdSkillSchema = new mongoose.Schema({
    name: { type: String, required: true },
    confidence: { type: Number, min: 0, max: 1, default: 0.7 },
    category: { type: String, default: 'other' }
}, { _id: false });

const resumeMatchSchema = new mongoose.Schema({
    resumeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resume',
        required: true
    },
    atsMatchScore: { type: Number, min: 0, max: 100, default: 0 },
    skillMatchPercentage: { type: Number, min: 0, max: 100, default: 0 },
    semanticSimilarity: { type: Number, min: 0, max: 1, default: 0 },
    missingSkills: [String],
    strongSkills: [String],
    suggestedResumeImprovements: [String],
    chartData: {
        matched: { type: Number, default: 0 },
        missing: { type: Number, default: 0 },
        related: { type: Number, default: 0 }
    }
}, { _id: false });

const jobDescriptionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    title: { type: String, default: 'Target Job Description' },
    sourceType: {
        type: String,
        enum: ['text', 'pdf'],
        default: 'text'
    },
    rawText: { type: String, required: true },
    extractedSkills: [jdSkillSchema],
    targetCompany: { type: String, default: '' },
    targetRole: { type: String, default: '' },
    latestResumeMatch: resumeMatchSchema
}, {
    timestamps: true
});

jobDescriptionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('JobDescription', jobDescriptionSchema);
