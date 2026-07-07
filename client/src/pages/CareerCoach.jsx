import { useEffect, useState } from 'react';
import { BrainCircuit, Sparkles, Wand2 } from 'lucide-react';
import { analyticsService, coachService, resumeService, roadmapService } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CareerCoach() {
    const { user } = useAuth();
    const [role, setRole] = useState(user?.targetRole || 'Full Stack Developer');
    const [resumeHistory, setResumeHistory] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [coachResult, setCoachResult] = useState(null);
    const [roadmap, setRoadmap] = useState(null);
    const [loadingCoach, setLoadingCoach] = useState(false);
    const [loadingRoadmap, setLoadingRoadmap] = useState(false);

    useEffect(() => {
        Promise.allSettled([resumeService.getHistory(), analyticsService.getDashboard(), roadmapService.getActive()]).then(([resumeRes, analyticsRes, roadmapRes]) => {
            if (resumeRes.status === 'fulfilled') {
                setResumeHistory(resumeRes.value.data.data || []);
            }
            if (analyticsRes.status === 'fulfilled') {
                setAnalytics(analyticsRes.value.data.data);
            }
            if (roadmapRes.status === 'fulfilled') {
                setRoadmap(roadmapRes.value.data.data);
            }
        });
    }, []);

    const latestResume = resumeHistory[0];
    const weakSkills = latestResume?.skillGapAnalysis?.missingSkills || [];
    const strongSkills = latestResume?.skillGapAnalysis?.matchedSkills || [];

    const generateCoachAdvice = async () => {
        setLoadingCoach(true);
        try {
            const response = await coachService.advise({
                target_role: role,
                score_trend: (analytics?.recentScores || []).map((item) => item.score || item.overallScore || 0),
                strong_skills: strongSkills,
                weak_skills: weakSkills,
                roadmap_focus: (roadmap?.weeklyModules || []).map((module) => module.focusArea)
            });
            setCoachResult(response.data);
        } finally {
            setLoadingCoach(false);
        }
    };

    const generateRoadmap = async () => {
        setLoadingRoadmap(true);
        try {
            const response = await roadmapService.generate({
                targetRole: role,
                missingSkills: weakSkills
            });
            setRoadmap(response.data.data);
        } finally {
            setLoadingRoadmap(false);
        }
    };

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">AI coach</p>
                    <h2>Translate your metrics into weekly action.</h2>
                    <p className="muted">
                        This view uses your persisted analytics and resume gaps to request
                        fresh coaching guidance and roadmap generation from the AI service.
                    </p>
                </div>
            </section>

            <section className="grid-2">
                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Coaching controls</h3>
                    </div>

                    <label className="input-group">
                        <span>Target role</span>
                        <input value={role} onChange={(event) => setRole(event.target.value)} />
                    </label>

                    <div className="tag-row">
                        {strongSkills.map((skill) => <span className="tag success" key={skill}>{skill}</span>)}
                        {weakSkills.map((skill) => <span className="tag warning" key={skill}>{skill}</span>)}
                    </div>

                    <div className="button-row">
                        <button className="btn btn-primary" onClick={generateCoachAdvice} disabled={loadingCoach}>
                            <BrainCircuit size={16} />
                            {loadingCoach ? 'Generating...' : 'Generate advice'}
                        </button>
                        <button className="btn btn-secondary" onClick={generateRoadmap} disabled={loadingRoadmap}>
                            <Wand2 size={16} />
                            {loadingRoadmap ? 'Building...' : 'Generate roadmap'}
                        </button>
                    </div>
                </article>

                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Coach output</h3>
                        <Sparkles size={18} />
                    </div>
                    {coachResult ? (
                        <>
                            <div className="insight-card">
                                <strong>{coachResult.progress_summary || 'Guidance generated'}</strong>
                            </div>
                            <div className="mini-list">
                                {(coachResult.top_priorities || []).map((item) => <span key={item}>{item}</span>)}
                            </div>
                            <div className="mini-list">
                                {(coachResult.weekly_plan || []).map((item) => <span key={item}>{item}</span>)}
                            </div>
                            <p className="muted">{coachResult.motivation_note}</p>
                        </>
                    ) : (
                        <div className="empty-state">Generate advice to get a role-specific coaching brief.</div>
                    )}
                </article>
            </section>

            <section className="panel">
                <div className="section-head">
                    <h3>Active roadmap</h3>
                </div>
                {roadmap?.weeklyModules?.length ? (
                    <div className="stack-sm">
                        <div className="insight-card">
                            <strong>{roadmap.overallGoal || 'Roadmap generated'}</strong>
                        </div>
                        {roadmap.weeklyModules.map((module, index) => (
                            <div className="list-row" key={module._id || `${module.focusArea}-${index}`}>
                                <div>
                                    <strong>Week {module.weekNum}</strong>
                                    <span>{module.focusArea}</span>
                                </div>
                                <div className="align-right">
                                    <strong>{module.status || 'pending'}</strong>
                                    <span>{module.description}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="empty-state">Generate a roadmap from your missing skills.</div>
                )}
            </section>
        </div>
    );
}
