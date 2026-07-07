import { useEffect, useState } from 'react';
import { profileService } from '../services/api';

export default function ProfilePage() {
    const [profile, setProfile] = useState(null);
    const [history, setHistory] = useState([]);

    useEffect(() => {
        Promise.allSettled([profileService.getMe(), profileService.getHistory({ page: 1, limit: 8 })]).then(([profileRes, historyRes]) => {
            if (profileRes.status === 'fulfilled') {
                setProfile(profileRes.value.data.data);
            }
            if (historyRes.status === 'fulfilled') {
                setHistory(historyRes.value.data.data || []);
            }
        });
    }, []);

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">Candidate profile</p>
                    <h2>Persistent prep memory across resumes, interviews, and roadmaps.</h2>
                    <p className="muted">This view turns isolated mock sessions into a profile that compounds over time.</p>
                </div>
            </section>

            <section className="grid-2">
                <article className="panel stack-md">
                    <div className="section-head"><h3>Profile signals</h3></div>
                    <div className="metric-grid profile-grid">
                        <div className="metric-card"><span>Resume score</span><strong>{profile?.lastResumeScore || 0}</strong></div>
                        <div className="metric-card"><span>ATS match</span><strong>{profile?.lastAtsMatchScore || 0}</strong></div>
                        <div className="metric-card"><span>Readiness</span><strong>{profile?.interviewReadinessScore || 0}</strong></div>
                        <div className="metric-card"><span>Streak</span><strong>{profile?.learningStreak || 0}</strong></div>
                    </div>
                </article>

                <article className="panel stack-md">
                    <div className="section-head"><h3>Strengths and gaps</h3></div>
                    <div className="grid-split">
                        <div className="insight-card">
                            <span>Strong areas</span>
                            <strong>{(profile?.strongAreas || []).slice(0, 8).join(', ') || 'No strengths tracked yet'}</strong>
                        </div>
                        <div className="insight-card warning">
                            <span>Weak areas</span>
                            <strong>{(profile?.weakAreas || []).slice(0, 8).join(', ') || 'No weak areas tracked yet'}</strong>
                        </div>
                    </div>
                    <div className="tag-row">
                        {(profile?.completedLearningTopics || []).map((topic) => <span key={topic} className="tag">{topic}</span>)}
                    </div>
                </article>
            </section>

            <section className="panel">
                <div className="section-head"><h3>Interview history</h3></div>
                <div className="stack-sm">
                    {history.length ? history.map((session) => (
                        <div className="list-row" key={session._id}>
                            <div>
                                <strong>{session.targetRole}</strong>
                                <span>{session.status.replace('_', ' ')}</span>
                            </div>
                            <div className="align-right">
                                <strong>{session.overallScore || 0}</strong>
                                <span>{new Date(session.createdAt || session.startedAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    )) : <div className="empty-state">No persisted history yet.</div>}
                </div>
            </section>
        </div>
    );
}
