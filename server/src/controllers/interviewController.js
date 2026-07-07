const aiService = require('../services/aiService');
const { getQuestionsForRole } = require('../services/questionBank');
const profileService = require('../services/profileService');

// In-memory store
const inMemorySessions = [];

const startInterview = async (req, res, next) => {
    try {
        const { targetRole, resumeId, difficulty, questionCount, targetCompany } = req.body;
        const userId = req.user.id;
        const mongoose = require('mongoose');
        let profile = null;
        if (mongoose.connection.readyState === 1) {
            profile = await require('../models/CandidateProfile').findOne({ userId });
        }
        const adaptiveDifficulty = difficulty || (profile?.interviewReadinessScore > 80 ? 'hard' : profile?.interviewReadinessScore > 55 ? 'medium' : 'easy');

        let questions = [];

        // Try to generate tailored questions if resume is provided
        if (resumeId) {
            try {
                let resumeAnalysis = null;

                if (mongoose.connection.readyState === 1) {
                    const Resume = require('../models/Resume');
                    const resume = await Resume.findOne({ _id: resumeId, userId });
                    if (resume) {
                        resumeAnalysis = {
                            extracted_skills: resume.extractedSkills,
                            skill_gap: {
                                matched_skills: resume.skillGapAnalysis.matchedSkills,
                                missing_skills: resume.skillGapAnalysis.missingSkills,
                                overall_match: resume.skillGapAnalysis.overallMatch
                            },
                            performance_context: {
                                previous_scores: profile?.progressHistory?.map((item) => item.interviewReadiness).slice(-5) || [],
                                weak_areas: profile?.weakAreas || [],
                                strong_areas: profile?.strongAreas || []
                            },
                            target_company: targetCompany || profile?.targetCompany || ''
                        };
                    }
                } else {
                    const { inMemoryResumes } = require('./resumeController');
                    const resume = inMemoryResumes.find(r => r._id === resumeId && r.userId === userId);
                    if (resume) {
                        resumeAnalysis = {
                            extracted_skills: resume.extractedSkills,
                            skill_gap: {
                                matched_skills: resume.skillGapAnalysis.matchedSkills,
                                missing_skills: resume.skillGapAnalysis.missingSkills,
                                overall_match: resume.skillGapAnalysis.overallMatch
                            },
                            performance_context: {},
                            target_company: targetCompany || ''
                        };
                    }
                }

                if (resumeAnalysis) {
                    const aiQuestions = await aiService.generateQuestions(
                        resumeAnalysis,
                        targetRole,
                        adaptiveDifficulty,
                        questionCount || 5
                    );
                    if (aiQuestions) questions = aiQuestions;
                }
            } catch (aiError) {
                console.error('Failed to generate AI questions, falling back to bank:', aiError.message);
            }
        }

        // Fallback to static question bank if needed
        if (questions.length === 0) {
            questions = getQuestionsForRole(targetRole, {
                difficulty: adaptiveDifficulty,
                questionCount: questionCount || 5
            });
        }

        const sessionData = {
            userId,
            resumeId: resumeId || null,
            targetRole,
            status: 'in_progress',
            questions: questions.map(q => ({
                ...q,
                skills: q.skills || q.expectedTopics || [],
                userAnswer: '',
                evaluation: null,
                answeredAt: null
            })),
            currentQuestionIndex: 0,
            overallScore: 0,
            adaptiveDifficulty,
            focusAreas: profile?.weakAreas?.slice(0, 6) || [],
            duration: 0,
            startedAt: new Date(),
            completedAt: null
        };

        if (mongoose.connection.readyState === 1) {
            const InterviewSession = require('../models/InterviewSession');
            const session = await InterviewSession.create(sessionData);
            return res.status(201).json({ success: true, data: session });
        }

        inMemorySessions.push(sessionData);
        res.status(201).json({ success: true, data: sessionData });
    } catch (error) {
        next(error);
    }
};

const getSession = async (req, res, next) => {
    try {
        const { sessionId } = req.params;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const InterviewSession = require('../models/InterviewSession');
            const session = await InterviewSession.findOne({ _id: sessionId, userId: req.user.id });
            if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
            return res.json({ success: true, data: session });
        }

        const session = inMemorySessions.find(s => s._id === sessionId && s.userId === req.user.id);
        if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
        res.json({ success: true, data: session });
    } catch (error) {
        next(error);
    }
};

const submitAnswer = async (req, res, next) => {
    try {
        const { sessionId } = req.params;
        const { answer, questionIndex } = req.body;
        const mongoose = require('mongoose');

        let session;
        if (mongoose.connection.readyState === 1) {
            const InterviewSession = require('../models/InterviewSession');
            session = await InterviewSession.findOne({ _id: sessionId, userId: req.user.id });
        } else {
            session = inMemorySessions.find(s => s._id === sessionId && s.userId === req.user.id);
        }

        if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
        if (session.status === 'completed') {
            return res.status(400).json({ success: false, message: 'Session already completed.' });
        }
        if (questionIndex >= session.questions.length) {
            return res.status(400).json({ success: false, message: 'Invalid question index.' });
        }

        const question = session.questions[questionIndex];

        // Evaluate answer via AI service
        const evaluation = await aiService.evaluateAnswer(question, answer, session.targetRole);

        // Update question with answer and evaluation
        session.questions[questionIndex].userAnswer = answer;
        session.questions[questionIndex].answeredAt = new Date();
        session.questions[questionIndex].evaluation = {
            score: evaluation.score || 0,
            relevance: evaluation.relevance || 0,
            completeness: evaluation.completeness || 0,
            technicalAccuracy: evaluation.technical_accuracy || evaluation.technicalAccuracy || 0,
            communication: evaluation.communication_quality || evaluation.communicationQuality || 0,
            confidence: evaluation.confidence || 0,
            feedback: evaluation.feedback || '',
            strengths: evaluation.strengths || [],
            improvements: evaluation.improvements || [],
            missingConcepts: evaluation.missingConcepts || [],
            modelAnswer: evaluation.modelAnswer || evaluation.better_answer_example || '',
            recommendedResources: evaluation.recommendedResources || []
        };

        // Update current question index
        session.currentQuestionIndex = Math.min(questionIndex + 1, session.questions.length);

        // Save
        if (mongoose.connection.readyState === 1) {
            session.markModified('questions');
            await session.save();
        }

        res.json({
            success: true,
            data: {
                evaluation: session.questions[questionIndex].evaluation,
                nextQuestionIndex: session.currentQuestionIndex,
                isLastQuestion: session.currentQuestionIndex >= session.questions.length
            }
        });
    } catch (error) {
        next(error);
    }
};

const completeSession = async (req, res, next) => {
    try {
        const { sessionId } = req.params;
        const mongoose = require('mongoose');

        let session;
        if (mongoose.connection.readyState === 1) {
            const InterviewSession = require('../models/InterviewSession');
            session = await InterviewSession.findOne({ _id: sessionId, userId: req.user.id });
        } else {
            session = inMemorySessions.find(s => s._id === sessionId && s.userId === req.user.id);
        }

        if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

        // Calculate overall score
        const answeredQuestions = session.questions.filter(q => q.evaluation);
        const totalScore = answeredQuestions.reduce((sum, q) => sum + (q.evaluation?.score || 0), 0);
        const overallScore = answeredQuestions.length > 0 ? Math.round(totalScore / answeredQuestions.length) : 0;

        session.status = 'completed';
        session.overallScore = overallScore;
        session.completedAt = new Date();
        session.duration = Math.round((new Date() - new Date(session.startedAt)) / 1000);

        if (mongoose.connection.readyState === 1) {
            await session.save();

            // Save score analytics
            const Score = require('../models/Score');
            const categoryScores = { technical: 0, behavioral: 0, systemDesign: 0 };
            const categoryCounts = { technical: 0, behavioral: 0, systemDesign: 0 };

            answeredQuestions.forEach(q => {
                const cat = q.category === 'system_design' ? 'systemDesign' : q.category;
                if (categoryScores[cat] !== undefined) {
                    categoryScores[cat] += q.evaluation.score;
                    categoryCounts[cat]++;
                }
            });

            Object.keys(categoryScores).forEach(cat => {
                if (categoryCounts[cat] > 0) {
                    categoryScores[cat] = Math.round(categoryScores[cat] / categoryCounts[cat]);
                }
            });

            await Score.create({
                userId: req.user.id,
                sessionId: session._id,
                metrics: {
                    overallScore,
                    categoryScores,
                    totalQuestions: session.questions.length,
                    answeredQuestions: answeredQuestions.length,
                    timePerQuestion: answeredQuestions.length > 0 ? Math.round(session.duration / answeredQuestions.length) : 0
                },
                trends: [{ date: new Date(), score: overallScore }]
            });
            await profileService.syncInterviewOutcome(req.user, session);
        }

        res.json({ success: true, data: session });
    } catch (error) {
        next(error);
    }
};

const getInterviewHistory = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const mongoose = require('mongoose');

        if (mongoose.connection.readyState === 1) {
            const InterviewSession = require('../models/InterviewSession');
            const sessions = await InterviewSession.find({ userId })
                .sort({ createdAt: -1 })
                .select('targetRole status overallScore duration startedAt completedAt questions');
            return res.json({
                success: true,
                data: sessions.map(s => ({
                    ...s.toObject(),
                    questionCount: s.questions.length,
                    answeredCount: s.questions.filter(q => q.userAnswer).length
                })),
                count: sessions.length
            });
        }

        const sessions = inMemorySessions
            .filter(s => s.userId === userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .map(s => ({
                _id: s._id,
                targetRole: s.targetRole,
                status: s.status,
                overallScore: s.overallScore,
                duration: s.duration,
                startedAt: s.startedAt,
                completedAt: s.completedAt,
                questionCount: s.questions.length,
                answeredCount: s.questions.filter(q => q.userAnswer).length
            }));
        res.json({ success: true, data: sessions, count: sessions.length });
    } catch (error) {
        next(error);
    }
};

module.exports = { startInterview, getSession, submitAnswer, completeSession, getInterviewHistory, inMemorySessions };
