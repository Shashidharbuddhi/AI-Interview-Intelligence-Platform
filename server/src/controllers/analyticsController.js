const { inMemorySessions } = require('./interviewController');

const getDashboard = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const Score = require('../models/Score');
            const InterviewSession = require('../models/InterviewSession');
            const Resume = require('../models/Resume');
            const CandidateProfile = require('../models/CandidateProfile');
            const JobDescription = require('../models/JobDescription');
            const recommendationService = require('../services/recommendationService');

            const [scores, sessions, resumes, profile, latestJd] = await Promise.all([
                Score.find({ userId }).sort({ createdAt: -1 }).limit(20),
                InterviewSession.find({ userId }).sort({ createdAt: -1 }).limit(10),
                Resume.find({ userId }).sort({ createdAt: -1 }).limit(5),
                CandidateProfile.findOne({ userId }),
                JobDescription.findOne({ userId }).sort({ createdAt: -1 })
            ]);

            const totalInterviews = sessions.length;
            const completedInterviews = sessions.filter(s => s.status === 'completed').length;
            const avgScore = scores.length > 0
                ? Math.round(scores.reduce((sum, s) => sum + s.metrics.overallScore, 0) / scores.length)
                : 0;

            const recentScores = scores.slice(0, 10).map(s => ({
                date: s.createdAt,
                score: s.metrics.overallScore,
                categoryScores: s.metrics.categoryScores
            }));

            const radarSkills = (profile?.activeSkills || []).slice(0, 6).map((skill) => ({
                skill: skill.name,
                level: skill.level,
                gap: (profile?.weakAreas || []).includes(skill.name) ? 80 : 30
            }));

            const interviewReadiness = profile?.interviewReadinessScore || avgScore;

            return res.json({
                success: true,
                data: {
                    summary: {
                        totalInterviews,
                        completedInterviews,
                        averageScore: avgScore,
                        resumesAnalyzed: resumes.length,
                        totalQuestionsAnswered: scores.reduce((sum, s) => sum + s.metrics.answeredQuestions, 0),
                        resumeScore: profile?.lastResumeScore || resumes[0]?.resumeScore || 0,
                        atsMatch: profile?.lastAtsMatchScore || latestJd?.latestResumeMatch?.atsMatchScore || 0,
                        interviewReadiness,
                        learningStreak: profile?.learningStreak || 0
                    },
                    recentScores,
                    weeklyProgress: (profile?.progressHistory || []).slice(-7).map((item, index) => ({
                        label: `W${index + 1}`,
                        readiness: item.interviewReadiness || 0,
                        resumeScore: item.resumeScore || 0,
                        atsMatch: item.atsMatchScore || 0
                    })),
                    radarSkills,
                    recommendations: recommendationService.build(profile, resumes[0]),
                    profileHighlights: {
                        weakAreas: profile?.weakAreas || [],
                        strongAreas: profile?.strongAreas || [],
                        recentlyPracticedTopics: profile?.metadata?.lastPracticedTopics || [],
                        upcomingGoals: profile?.upcomingGoals || []
                    },
                    recentSessions: sessions.slice(0, 5).map(s => ({
                        _id: s._id,
                        targetRole: s.targetRole,
                        status: s.status,
                        overallScore: s.overallScore,
                        startedAt: s.startedAt,
                        duration: s.duration
                    })),
                    latestResume: resumes[0] ? {
                        skillGapAnalysis: resumes[0].skillGapAnalysis,
                        targetRole: resumes[0].targetRole,
                        extractedSkills: resumes[0].extractedSkills.slice(0, 10),
                        resumeScore: resumes[0].resumeScore || 0
                    } : null,
                    latestMatch: latestJd?.latestResumeMatch || null
                }
            });
        }

        // In-memory fallback
        const sessions = inMemorySessions.filter(s => s.userId === userId);
        const completedSessions = sessions.filter(s => s.status === 'completed');
        const avgScore = completedSessions.length > 0
            ? Math.round(completedSessions.reduce((sum, s) => sum + s.overallScore, 0) / completedSessions.length)
            : 0;

        res.json({
            success: true,
            data: {
                summary: {
                    totalInterviews: sessions.length,
                    completedInterviews: completedSessions.length,
                    averageScore: avgScore,
                    resumesAnalyzed: 0,
                    totalQuestionsAnswered: completedSessions.reduce((sum, s) =>
                        sum + s.questions.filter(q => q.userAnswer).length, 0)
                },
                recentScores: completedSessions.slice(0, 10).map(s => ({
                    date: s.completedAt,
                    score: s.overallScore
                })),
                recentSessions: sessions.slice(0, 5).map(s => ({
                    _id: s._id, targetRole: s.targetRole, status: s.status,
                    overallScore: s.overallScore, startedAt: s.startedAt, duration: s.duration
                })),
                latestResume: null
            }
        });
    } catch (error) {
        next(error);
    }
};

const getTrends = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const Score = require('../models/Score');
            const scores = await Score.find({ userId }).sort({ createdAt: 1 }).limit(50);

            return res.json({
                success: true,
                data: scores.map(s => ({
                    date: s.createdAt,
                    overallScore: s.metrics.overallScore,
                    categoryScores: s.metrics.categoryScores
                }))
            });
        }

        const sessions = inMemorySessions
            .filter(s => s.userId === userId && s.status === 'completed')
            .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));

        res.json({
            success: true,
            data: sessions.map(s => ({
                date: s.completedAt,
                overallScore: s.overallScore
            }))
        });
    } catch (error) {
        next(error);
    }
};

const getSkillPerformance = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const Score = require('../models/Score');
            const CandidateProfile = require('../models/CandidateProfile');
            const scores = await Score.find({ userId }).sort({ createdAt: -1 }).limit(20);
            const profile = await CandidateProfile.findOne({ userId });

            const avgCategories = { technical: 0, behavioral: 0, systemDesign: 0 };
            const counts = { technical: 0, behavioral: 0, systemDesign: 0 };

            scores.forEach(s => {
                Object.keys(avgCategories).forEach(cat => {
                    if (s.metrics.categoryScores[cat] > 0) {
                        avgCategories[cat] += s.metrics.categoryScores[cat];
                        counts[cat]++;
                    }
                });
            });

            Object.keys(avgCategories).forEach(cat => {
                if (counts[cat] > 0) avgCategories[cat] = Math.round(avgCategories[cat] / counts[cat]);
            });

            return res.json({
                success: true,
                data: {
                    categoryAverages: avgCategories,
                    totalSessions: scores.length,
                    strongAreas: profile?.strongAreas || [],
                    weakAreas: profile?.weakAreas || [],
                    radar: (profile?.activeSkills || []).slice(0, 8).map((skill) => ({ skill: skill.name, score: skill.level }))
                }
            });
        }

        res.json({ success: true, data: { categoryAverages: { technical: 0, behavioral: 0, systemDesign: 0 }, totalSessions: 0 } });
    } catch (error) {
        next(error);
    }
};

module.exports = { getDashboard, getTrends, getSkillPerformance };
