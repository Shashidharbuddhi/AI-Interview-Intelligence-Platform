const aiService = require('../services/aiService');
const profileService = require('../services/profileService');
// In-memory store
const inMemoryResumes = [];
const inMemoryJobDescriptions = [];

const uploadResume = async (req, res, next) => {
    try {
        const { resumeText, targetRole, fileName } = req.body;
        const userId = req.user.id;
        const uploadedFile = req.file;

        if (!targetRole) {
            return res.status(400).json({ success: false, message: 'targetRole is required.' });
        }

        if (!resumeText && !uploadedFile) {
            return res.status(400).json({ success: false, message: 'Provide resume text or upload a PDF.' });
        }

        let analysis;
        let normalizedText = resumeText;
        let parsedDocument = null;

        if (uploadedFile) {
            analysis = await aiService.analyzeResumeFile(uploadedFile.buffer, uploadedFile.originalname, targetRole);
            normalizedText = analysis.normalized_text || analysis.parsed_document?.extracted_text_preview || '';
            parsedDocument = analysis.parsed_document || null;
        } else {
            analysis = await aiService.analyzeResume(resumeText, targetRole);
        }

        const resumeData = {
            userId,
            fileName: uploadedFile?.originalname || fileName || 'resume.txt',
            rawText: normalizedText,
            targetRole,
            extractedSkills: analysis.extracted_skills || [],
            analysisSummary: analysis.summary || '',
            semanticClusters: analysis.semantic_clusters || [],
            resumeScore: analysis.resume_score || analysis.skill_gap?.overall_match || 0,
            skillGapAnalysis: {
                matchedSkills: analysis.skill_gap?.matched_skills || [],
                missingSkills: analysis.skill_gap?.missing_skills || [],
                strongSkills: analysis.strong_skills || analysis.skill_gap?.matched_skills || [],
                suggestedImprovements: analysis.suggested_resume_improvements || [],
                overallMatch: analysis.skill_gap?.overall_match || 0
            },
            analyzedAt: new Date(),
            sourceType: uploadedFile ? 'pdf' : 'text',
            parsedDocument
        };

        // Try MongoDB first
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState === 1) {
            const Resume = require('../models/Resume');
            const resume = await Resume.create(resumeData);
            await profileService.syncResumeAnalysis(req.user, resume);
            return res.status(201).json({ success: true, data: resume });
        }

        // In-memory fallback
        const savedResume = { _id: Date.now().toString(36) + Math.random().toString(36).slice(2), ...resumeData };
        inMemoryResumes.push(savedResume);
        res.status(201).json({ success: true, data: savedResume });
    } catch (error) {
        next(error);
    }
};

const matchJobDescription = async (req, res, next) => {
    try {
        const Resume = require('../models/Resume');
        const JobDescription = require('../models/JobDescription');
        const { resumeId, jobDescriptionText, targetCompany, targetRole, title } = req.body;
        const uploadedFile = req.files?.jobDescriptionFile?.[0];

        if (!resumeId) {
            return res.status(400).json({ success: false, message: 'resumeId is required.' });
        }
        if (!jobDescriptionText && !uploadedFile) {
            return res.status(400).json({ success: false, message: 'Provide jobDescriptionText or upload a PDF.' });
        }

        let resume;
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState === 1) {
            resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
        } else {
            resume = inMemoryResumes.find((item) => item._id === resumeId && item.userId === req.user.id);
        }
        if (!resume) {
            return res.status(404).json({ success: false, message: 'Resume not found.' });
        }

        const jdText = jobDescriptionText || uploadedFile.buffer.toString('utf8');
        const match = await aiService.matchResumeToJob({
            resume_text: resume.rawText,
            job_description_text: jdText,
            target_role: targetRole || resume.targetRole || '',
            target_company: targetCompany || ''
        });

        const payload = {
            userId: req.user.id,
            title: title || targetRole || 'Target Job Description',
            rawText: jdText,
            sourceType: uploadedFile ? 'pdf' : 'text',
            extractedSkills: match.job_description_skills || [],
            targetCompany: targetCompany || '',
            targetRole: targetRole || resume.targetRole || '',
            latestResumeMatch: {
                resumeId: resume._id,
                atsMatchScore: match.ats_match_score || 0,
                skillMatchPercentage: match.skill_match_percentage || 0,
                semanticSimilarity: match.semantic_similarity || 0,
                missingSkills: match.missing_skills || [],
                strongSkills: match.strong_skills || [],
                suggestedResumeImprovements: match.suggested_resume_improvements || [],
                chartData: match.chart_data || { matched: 0, missing: 0, related: 0 }
            }
        };

        if (mongoose.connection.readyState === 1) {
            const savedJd = await JobDescription.create(payload);
            const profile = await profileService.ensureProfile(req.user);
            profile.analyzedJobDescriptions = [savedJd._id, ...(profile.analyzedJobDescriptions || [])].slice(0, 20);
            profile.lastAtsMatchScore = payload.latestResumeMatch.atsMatchScore;
            profile.targetCompany = payload.targetCompany;
            await profile.save();
            return res.status(201).json({ success: true, data: savedJd });
        }

        const saved = { _id: `jd_${Date.now()}`, ...payload };
        inMemoryJobDescriptions.push(saved);
        return res.status(201).json({ success: true, data: saved });
    } catch (error) {
        next(error);
    }
};

const getResumeHistory = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const Resume = require('../models/Resume');
            const resumes = await Resume.find({ userId }).sort({ createdAt: -1 }).select('-rawText');
            return res.json({ success: true, data: resumes, count: resumes.length });
        }

        const resumes = inMemoryResumes
            .filter(r => r.userId === userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .map(({ rawText, ...rest }) => rest);
        res.json({ success: true, data: resumes, count: resumes.length });
    } catch (error) {
        next(error);
    }
};

const getResumeById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const Resume = require('../models/Resume');
            const resume = await Resume.findOne({ _id: id, userId: req.user.id });
            if (!resume) return res.status(404).json({ success: false, message: 'Resume not found.' });
            return res.json({ success: true, data: resume });
        }

        const resume = inMemoryResumes.find(r => r._id === id && r.userId === req.user.id);
        if (!resume) return res.status(404).json({ success: false, message: 'Resume not found.' });
        res.json({ success: true, data: resume });
    } catch (error) {
        next(error);
    }
};

const getSkillGap = async (req, res, next) => {
    try {
        const { id } = req.params;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const Resume = require('../models/Resume');
            const resume = await Resume.findOne({ _id: id, userId: req.user.id })
                .select('extractedSkills skillGapAnalysis targetRole');
            if (!resume) return res.status(404).json({ success: false, message: 'Resume not found.' });
            return res.json({ success: true, data: resume });
        }

        const resume = inMemoryResumes.find(r => r._id === id && r.userId === req.user.id);
        if (!resume) return res.status(404).json({ success: false, message: 'Resume not found.' });
        res.json({
            success: true,
            data: {
                extractedSkills: resume.extractedSkills,
                skillGapAnalysis: resume.skillGapAnalysis,
                targetRole: resume.targetRole
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { uploadResume, matchJobDescription, getResumeHistory, getResumeById, getSkillGap, inMemoryResumes, inMemoryJobDescriptions };
