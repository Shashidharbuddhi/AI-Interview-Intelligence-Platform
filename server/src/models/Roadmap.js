const mongoose = require('mongoose');

const roadmapModuleSchema = new mongoose.Schema({
    weekNum: {
        type: Number,
        required: true
    },
    focusArea: {
        type: String,
        required: true
    },
    description: String,
    resources: [{
        title: String,
        url: String,
        type: { type: String, enum: ['video', 'article', 'course', 'project'] }
    }],
    status: {
        type: String,
        enum: ['pending', 'in_progress', 'completed'],
        default: 'pending'
    }
}, { _id: false });

const roadmapSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    targetRole: {
        type: String,
        required: true
    },
    overallGoal: String,
    sourceSignals: {
        missingSkills: [String],
        weakAreas: [String],
        targetCompany: String
    },
    progressPercent: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    version: {
        type: Number,
        default: 1
    },
    weeklyModules: [roadmapModuleSchema],
    generatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Roadmap', roadmapSchema);
