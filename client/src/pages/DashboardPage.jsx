import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BrainCircuit, CheckCircle2, FileSearch, Gauge, Sparkles, Target } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsService, coachService, roadmapService } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
    const { user } = useAuth();
    const [dashboard, setDashboard] = useState(null);
    const [roadmap, setRoadmap] = useState(null);
    const [coachAdvice, setCoachAdvice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;

        async function load() {
            try {
                setLoading(true);
                const [dashboardRes, roadmapRes] = await Promise.allSettled([
                    analyticsService.getDashboard(),
                    roadmapService.getActive()
                ]);

                if (!active) {
                    return;
                }

                if (dashboardRes.status === 'fulfilled') {
                    setDashboard(dashboardRes.value.data.data);
                } else {
                    setError('Unable to load dashboard metrics.');
                }

                if (roadmapRes.status === 'fulfilled') {
                    setRoadmap(roadmapRes.value.data.data);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        load();
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!dashboard) {
            return;
        }

        const runCoach = async () => {
            try {
                const summary = dashboard.summary || {};
                const latestResume = dashboard.latestResume || {};
                const response = await coachService.advise({
                    target_role: user?.targetRole || latestResume.targetRole || 'Software Engineer',
                    score_trend: (dashboard.recentScores || []).map((item) => item.score || item.overallScore || 0),
                    strong_skills: latestResume.skillGapAnalysis?.matchedSkills || [],
                    weak_skills: latestResume.skillGapAnalysis?.missingSkills || [],
                    roadmap_focus: (roadmap?.weeklyModules || []).map((module) => module.focusArea).slice(0, 4)
                });
                setCoachAdvice({ ...response.data, summary });
            } catch {
                setCoachAdvice(null);
            }
        };

        runCoach();
    }, [dashboard, roadmap, user]);

    const metrics = useMemo(() => {
        const summary = dashboard?.summary || {};
        return [
            { label: 'Interviews run', value: summary.totalInterviews || 0, icon: Target },
            { label: 'Completion rate', value: summary.totalInterviews ? `${Math.round((summary.completedInterviews / summary.totalInterviews) * 100)}%` : '0%', icon: CheckCircle2 },
            { label: 'Interview readiness', value: summary.interviewReadiness || 0, icon: Gauge },
            { label: 'ATS match', value: `${summary.atsMatch || 0}%`, icon: FileSearch }
        ];
    }, [dashboard]);

    if (loading) {
        return <div className="panel loading-state">Loading mission control...</div>;
    }

    return (
        <div className="stack-lg">
            <section className="hero-panel">
                <div>
                    <p className="eyebrow">Adaptive overview</p>
                    <h2>Build momentum toward {user?.targetRole || 'your next role'}.</h2>
                    <p className="muted">
                        This workspace blends backend session data with AI-generated recommendations
                        so you can move from resume gaps to sharper interviews without context switching.
                    </p>
                    <div className="hero-actions">
                        <Link className="btn btn-primary" to="/interview">
                            Start mock interview
                            <ArrowRight size={16} />
                        </Link>
                        <Link className="btn btn-secondary" to="/resume">Refresh resume analysis</Link>
                    </div>
                </div>

                <div className="hero-stat-card">
                    <span className="chip chip-accent">Live prep pulse</span>
                    <strong>{dashboard?.summary?.averageScore || 0}</strong>
                    <p>Average interview score across your recent sessions.</p>
                    <div className="mini-list">
                        <span>{dashboard?.summary?.completedInterviews || 0} completed sessions</span>
                        <span>{dashboard?.summary?.resumesAnalyzed || 0} resumes analyzed</span>
                    </div>
                </div>
            </section>

            {error ? <div className="panel error-banner">{error}</div> : null}

            <section className="metric-grid">
                {metrics.map(({ label, value, icon: Icon }) => (
                    <article key={label} className="metric-card">
                        <div className="metric-icon"><Icon size={18} /></div>
                        <span>{label}</span>
                        <strong>{value}</strong>
                    </article>
                ))}
            </section>

            <section className="grid-2">
                <article className="panel">
                    <div className="section-head">
                        <h3>Latest resume signal</h3>
                        <Link to="/resume">Open Resume Lab</Link>
                    </div>
                    {dashboard?.latestResume ? (
                        <div className="stack-md">
                            <div className="progress-shell">
                                <div className="progress-meta">
                                    <span>Resume score</span>
                                    <strong>{dashboard.latestResume.resumeScore || dashboard.latestResume.skillGapAnalysis?.overallMatch || 0}%</strong>
                                </div>
                                <div className="progress-bar">
                                    <div style={{ width: `${dashboard.latestResume.resumeScore || dashboard.latestResume.skillGapAnalysis?.overallMatch || 0}%` }} />
                                </div>
                            </div>
                            <div className="tag-row">
                                {(dashboard.latestResume.extractedSkills || []).map((skill) => (
                                    <span className="tag" key={skill.name || skill}>{skill.name || skill}</span>
                                ))}
                            </div>
                            <div className="insight-card">
                                <span>Missing skills</span>
                                <strong>{(dashboard.latestResume.skillGapAnalysis?.missingSkills || []).join(', ') || 'No active gaps detected'}</strong>
                            </div>
                        </div>
                    ) : (
                        <div className="empty-state">Upload a resume to unlock skill-gap analysis.</div>
                    )}
                </article>

                <article className="panel">
                    <div className="section-head">
                        <h3>AI coach snapshot</h3>
                        <Link to="/coach">Open coach</Link>
                    </div>
                    {coachAdvice ? (
                        <div className="stack-md">
                            <div className="insight-card">
                                <Sparkles size={16} />
                                <strong>{coachAdvice.progress_summary || coachAdvice.summary?.averageScore ? 'Progress-aware coaching generated.' : 'Coach guidance ready.'}</strong>
                            </div>
                            <p className="muted">{coachAdvice.motivation_note || coachAdvice.summary || 'Keep building repetitions with focused review.'}</p>
                            <div className="mini-list">
                                {(coachAdvice.top_priorities || coachAdvice.recommendations || []).slice(0, 3).map((item) => (
                                    <span key={item}>{item}</span>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="empty-state">Coach guidance will appear after analytics load.</div>
                    )}
                </article>
            </section>

            <section className="grid-2">
                <article className="panel chart-panel">
                    <div className="section-head">
                        <h3>Weekly progress</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={dashboard?.weeklyProgress || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                            <XAxis dataKey="label" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip />
                            <Area type="monotone" dataKey="readiness" stroke="#f59e0b" fill="rgba(245,158,11,0.24)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </article>

                <article className="panel chart-panel">
                    <div className="section-head">
                        <h3>Skill radar</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                        <RadarChart data={dashboard?.radarSkills || []}>
                            <PolarGrid stroke="rgba(255,255,255,0.12)" />
                            <PolarAngleAxis dataKey="skill" stroke="#cbd5e1" />
                            <Radar dataKey="level" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.4} />
                        </RadarChart>
                    </ResponsiveContainer>
                </article>
            </section>

            <section className="grid-2">
                <article className="panel">
                    <div className="section-head">
                        <h3>Recent interview sessions</h3>
                        <Link to="/analytics">View trends</Link>
                    </div>
                    <div className="stack-sm">
                        {(dashboard?.recentSessions || []).length ? (
                            dashboard.recentSessions.map((session) => (
                                <div key={session._id || `${session.targetRole}-${session.startedAt}`} className="list-row">
                                    <div>
                                        <strong>{session.targetRole}</strong>
                                        <span>{session.status.replace('_', ' ')}</span>
                                    </div>
                                    <div className="align-right">
                                        <strong>{session.overallScore || 0}</strong>
                                        <span>{new Date(session.startedAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="empty-state">No interviews yet. Start one to populate your timeline.</div>
                        )}
                    </div>
                </article>

                <article className="panel">
                    <div className="section-head">
                        <h3>Recommendations</h3>
                        <Link to="/profile">Open profile</Link>
                    </div>
                    {(dashboard?.recommendations || []).length ? (
                        <div className="stack-sm">
                            <div className="insight-card">
                                <BrainCircuit size={16} />
                                <strong>AI recommendations linked to your weak areas</strong>
                            </div>
                            {dashboard.recommendations.slice(0, 3).map((item) => (
                                <div key={item.id} className="list-row">
                                    <div>
                                        <strong>{item.title}</strong>
                                        <span>{item.focusArea}</span>
                                    </div>
                                    <span className="chip chip-accent">{item.type}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">Recommendations appear after your first saved resume and interview cycle.</div>
                    )}
                </article>
            </section>
        </div>
    );
}
