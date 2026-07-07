const axios = require('axios');
const config = require('../config');
const { Buffer } = require('buffer');

class AIService {
    constructor() {
        this.baseUrl = config.aiServiceUrl;
        this.client = axios.create({
            baseURL: this.baseUrl,
            timeout: 30000,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    async analyzeResume(resumeText, targetRole) {
        try {
            const response = await this.client.post('/ai/analyze-resume', {
                resume_text: resumeText,
                target_role: targetRole
            });
            return response.data;
        } catch (error) {
            console.error('AI Service - Resume Analysis Error:', error.message);
            // Fallback: return a basic analysis if AI service is down
            return this._fallbackResumeAnalysis(resumeText, targetRole);
        }
    }

    async analyzeResumeFile(fileBuffer, fileName, targetRole) {
        try {
            const response = await this.client.post('/ai/analyze-resume-binary', {
                file_name: fileName,
                target_role: targetRole,
                file_bytes_b64: Buffer.from(fileBuffer).toString('base64')
            });
            return response.data;
        } catch (error) {
            console.error('AI Service - Resume File Analysis Error:', error.message);
            throw error;
        }
    }

    async evaluateAnswer(question, answer, targetRole) {
        try {
            const response = await this.client.post('/ai/evaluate-answer', {
                question: question.text,
                answer: answer,
                target_role: targetRole,
                expected_topics: question.expectedTopics || [],
                category: question.category,
                difficulty: question.difficulty
            });
            const data = response.data;
            return {
                ...data,
                technicalAccuracy: data.technical_accuracy || data.technicalAccuracy || 0,
                clarityOfExplanation: data.clarity_of_explanation || data.clarityOfExplanation || 0,
                structuredThinking: data.structured_thinking || data.structuredThinking || 0,
                depthOfKnowledge: data.depth_of_knowledge || data.depthOfKnowledge || 0,
                communicationQuality: data.communication_quality || data.communicationQuality || 0,
                confidence: data.confidence || 0,
                missingConcepts: data.missing_concepts || [],
                modelAnswer: data.model_answer || '',
                recommendedResources: data.recommended_resources || [],
            };
        } catch (error) {
            console.error('AI Service - Answer Evaluation Error:', error.message);
            return this._fallbackEvaluation(question, answer);
        }
    }

    async generateFeedback(sessionData) {
        try {
            const response = await this.client.post('/ai/generate-feedback', sessionData);
            return response.data;
        } catch (error) {
            console.error('AI Service - Feedback Generation Error:', error.message);
            return this._fallbackFeedback(sessionData);
        }
    }

    async generateRoadmap(targetRole, missingSkills) {
        try {
            const response = await this.client.post('/ai/roadmap/generate', {
                target_role: targetRole,
                missing_skills: missingSkills
            });
            return response.data;
        } catch (error) {
            console.error('AI Service - Roadmap Generation Error:', error.message);
            return this._fallbackRoadmap(targetRole, missingSkills);
        }
    }

    async generateCareerAdvice(payload) {
        try {
            const response = await this.client.post('/ai/coach/advise', payload);
            return response.data;
        } catch (error) {
            console.error('AI Service - Career Coach Error:', error.message);
            return {
                progress_summary: 'Unable to generate coach guidance right now.',
                top_priorities: ['Improve answer structure', 'Practice role-specific depth'],
                weekly_plan: ['Run 3 mock interviews this week'],
                next_interview_focus: ['Clarity', 'Depth'],
                motivation_note: 'Stay consistent and iterate with feedback.'
            };
        }
    }

    async runAutonomousCycle(payload) {
        try {
            const response = await this.client.post('/ai/agents/run-autonomous-cycle', payload);
            return response.data;
        } catch (error) {
            console.error('AI Service - Autonomous Cycle Error:', error.message);
            return null;
        }
    }

    async generateQuestions(resumeAnalysis, targetRole, difficulty, count) {
        try {
            const response = await this.client.post('/ai/generate-questions', {
                resume_analysis: resumeAnalysis,
                target_role: targetRole,
                difficulty: difficulty || 'medium',
                count: count || 5,
                performance_context: resumeAnalysis.performance_context || {},
                target_company: resumeAnalysis.target_company || ''
            });
            return response.data.questions;
        } catch (error) {
            console.error('AI Service - Question Generation Error:', error.message);
            return null; // Return null to trigger static fallback in controller
        }
    }

    async matchResumeToJob(payload) {
        try {
            const response = await this.client.post('/ai/match-resume-job', payload);
            return response.data;
        } catch (error) {
            console.error('AI Service - Resume/JD Match Error:', error.message);
            return {
                ats_match_score: 0,
                skill_match_percentage: 0,
                missing_skills: [],
                strong_skills: [],
                suggested_resume_improvements: ['Semantic match service unavailable.'],
                chart_data: { matched: 0, missing: 0, related: 0 },
                semantic_similarity: 0
            };
        }
    }

    async healthCheck() {
        try {
            const response = await this.client.get('/ai/health');
            return response.data;
        } catch (error) {
            return { status: 'unavailable', message: error.message };
        }
    }

    // Fallback methods when AI service is unavailable
    _fallbackResumeAnalysis(resumeText, targetRole) {
        const text = resumeText.toLowerCase();
        const skillKeywords = {
            language: ['javascript', 'python', 'java', 'typescript', 'c++', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'c#', 'sql', 'html', 'css'],
            framework: ['react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring', 'next.js', 'fastapi', 'laravel', 'rails', 'svelte', 'nuxt'],
            tool: ['git', 'docker', 'kubernetes', 'jenkins', 'webpack', 'babel', 'terraform', 'ansible', 'nginx', 'redis', 'kafka', 'graphql', 'rest', 'ci/cd'],
            database: ['mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'dynamodb', 'firebase', 'cassandra', 'sqlite'],
            cloud: ['aws', 'azure', 'gcp', 'heroku', 'vercel', 'netlify', 'digitalocean', 'cloudflare'],
            methodology: ['agile', 'scrum', 'tdd', 'ci/cd', 'devops', 'microservices', 'design patterns', 'solid']
        };

        const extractedSkills = [];
        for (const [category, keywords] of Object.entries(skillKeywords)) {
            for (const keyword of keywords) {
                if (text.includes(keyword)) {
                    extractedSkills.push({
                        name: keyword.charAt(0).toUpperCase() + keyword.slice(1),
                        confidence: 0.7 + Math.random() * 0.3,
                        category
                    });
                }
            }
        }

        const roleSkillMap = {
            'frontend developer': ['react', 'javascript', 'typescript', 'css', 'html', 'webpack', 'next.js'],
            'backend developer': ['node.js', 'express', 'python', 'django', 'postgresql', 'mongodb', 'docker'],
            'full stack developer': ['react', 'node.js', 'express', 'mongodb', 'javascript', 'typescript', 'docker', 'git'],
            'data scientist': ['python', 'sql', 'tensorflow', 'pandas', 'numpy', 'machine learning'],
            'devops engineer': ['docker', 'kubernetes', 'aws', 'terraform', 'jenkins', 'ci/cd', 'linux'],
            'mobile developer': ['react native', 'swift', 'kotlin', 'flutter', 'firebase']
        };

        const normalizedRole = targetRole.toLowerCase();
        const roleSkills = roleSkillMap[normalizedRole] || roleSkillMap['full stack developer'];
        const extractedNames = extractedSkills.map(s => s.name.toLowerCase());
        const matchedSkills = roleSkills.filter(s => extractedNames.includes(s));
        const missingSkills = roleSkills.filter(s => !extractedNames.includes(s));
        const overallMatch = roleSkills.length > 0 ? Math.round((matchedSkills.length / roleSkills.length) * 100) : 50;

        return {
            extracted_skills: extractedSkills,
            skill_gap: { matched_skills: matchedSkills, missing_skills: missingSkills, overall_match: overallMatch }
        };
    }

    _fallbackEvaluation(question, answer) {
        const answerLength = answer.length;
        const relevance = Math.min(95, 40 + (answerLength / 20));
        const completeness = Math.min(90, 30 + (answerLength / 15));
        const technicalAccuracy = Math.min(85, 35 + (answerLength / 25));
        const score = Math.round((relevance + completeness + technicalAccuracy) / 3);

        return {
            score,
            relevance: Math.round(relevance),
            completeness: Math.round(completeness),
            technical_accuracy: Math.round(technicalAccuracy),
            technicalAccuracy: Math.round(technicalAccuracy),
            clarity_of_explanation: Math.round(completeness),
            structured_thinking: Math.round(relevance),
            depth_of_knowledge: Math.round(technicalAccuracy),
            communication_quality: Math.round(relevance),
            confidence: Math.round((relevance + completeness) / 2),
            missing_concepts: question.expectedTopics?.slice(0, 2) || [],
            feedback: `Your answer demonstrates understanding of the topic. Consider elaborating on key technical concepts for a stronger response.`,
            strengths: ['Provided a structured response', 'Addressed the core question'],
            improvements: ['Add more specific technical details', 'Include real-world examples', 'Discuss trade-offs and alternatives'],
            model_answer: 'Start with the core approach, explain trade-offs, and close with implementation details.',
            recommended_resources: [
                { title: 'System Design Primer', type: 'article', url: 'https://roadmap.sh/system-design' }
            ],
            better_answer_example: 'Start with the core approach, explain trade-offs, and close with implementation details.',
            improvement_recommendations: ['Use a structured framework', 'Add practical constraints', 'Quantify decisions where possible']
        };
    }

    _fallbackFeedback(sessionData) {
        return {
            summary: 'Good interview session. Focus on strengthening technical depth and providing more concrete examples.',
            recommendations: [
                'Practice explaining complex concepts simply',
                'Prepare specific examples from past projects',
                'Study system design fundamentals',
                'Review common data structures and algorithms'
            ]
        };
    }

    _fallbackRoadmap(targetRole, missingSkills) {
        return {
            overallGoal: `Master the core concepts of ${targetRole}`,
            weeklyModules: [
                {
                    weekNum: 1,
                    focusArea: "Fundamentals",
                    description: "Brush up on the basics of " + (missingSkills[0] || "your role"),
                    resources: [{ title: "FreeCodeCamp", url: "https://freecodecamp.org", type: "course" }],
                    status: "pending"
                }
            ]
        };
    }
}

module.exports = new AIService();
