const CandidateProfile = require('../models/CandidateProfile');

class ProfileService {
    async ensureProfile(user) {
        let profile = await CandidateProfile.findOne({ userId: user.id });
        if (!profile) {
            profile = await CandidateProfile.create({
                userId: user.id,
                targetRole: user.targetRole || '',
                upcomingGoals: ['Improve ATS score', 'Complete adaptive roadmap', 'Raise interview readiness']
            });
        }
        return profile;
    }

    async syncResumeAnalysis(user, resume) {
        const profile = await this.ensureProfile(user);
        const skillMap = new Map((profile.activeSkills || []).map((item) => [item.name.toLowerCase(), item]));

        for (const skill of resume.extractedSkills || []) {
            const key = skill.name.toLowerCase();
            const existing = skillMap.get(key);
            if (existing) {
                existing.level = Math.min(100, Math.round((existing.level + (skill.confidence || 0) * 100) / 2));
                existing.evidenceCount += 1;
                existing.lastSeenAt = new Date();
            } else {
                skillMap.set(key, {
                    name: skill.name,
                    category: skill.category,
                    level: Math.round((skill.confidence || 0.5) * 100),
                    evidenceCount: 1,
                    lastSeenAt: new Date()
                });
            }
        }

        profile.targetRole = resume.targetRole || profile.targetRole;
        profile.uploadedResumes = [resume._id, ...(profile.uploadedResumes || []).filter((id) => String(id) !== String(resume._id))].slice(0, 20);
        profile.strongAreas = [...new Set([...(resume.skillGapAnalysis?.strongSkills || []), ...(profile.strongAreas || [])])].slice(0, 20);
        profile.weakAreas = [...new Set([...(resume.skillGapAnalysis?.missingSkills || []), ...(profile.weakAreas || [])])].slice(0, 20);
        profile.activeSkills = Array.from(skillMap.values()).sort((a, b) => b.level - a.level).slice(0, 24);
        profile.lastResumeScore = resume.resumeScore || resume.skillGapAnalysis?.overallMatch || 0;
        await profile.save();
        return profile;
    }

    async syncInterviewOutcome(user, session) {
        const profile = await this.ensureProfile(user);
        const weakAreas = new Set(profile.weakAreas || []);
        const strongAreas = new Set(profile.strongAreas || []);
        const practicedTopics = new Set(profile.metadata?.lastPracticedTopics || []);

        for (const question of session.questions || []) {
            for (const topic of question.expectedTopics || []) {
                practicedTopics.add(topic);
            }
            if (question.evaluation?.score >= 75) {
                for (const skill of question.skills || question.expectedTopics || []) strongAreas.add(skill);
            }
            if (question.evaluation?.missingConcepts?.length) {
                for (const skill of question.evaluation.missingConcepts) weakAreas.add(skill);
            }
        }

        profile.interviewSessions = [session._id, ...(profile.interviewSessions || []).filter((id) => String(id) !== String(session._id))].slice(0, 50);
        profile.strongAreas = Array.from(strongAreas).slice(0, 24);
        profile.weakAreas = Array.from(weakAreas).slice(0, 24);
        profile.interviewReadinessScore = session.overallScore || 0;
        profile.metadata = {
            ...(profile.metadata || {}),
            lastPracticedTopics: Array.from(practicedTopics).slice(0, 20)
        };
        profile.progressHistory.push({
            date: new Date(),
            resumeScore: profile.lastResumeScore || 0,
            atsMatchScore: profile.lastAtsMatchScore || 0,
            interviewReadiness: profile.interviewReadinessScore || 0,
            completedTopics: (profile.completedLearningTopics || []).length,
            streak: profile.learningStreak || 0
        });
        profile.progressHistory = profile.progressHistory.slice(-24);
        await profile.save();
        return profile;
    }
}

module.exports = new ProfileService();
