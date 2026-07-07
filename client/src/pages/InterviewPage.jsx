import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Layers3, ShieldCheck, TimerReset } from 'lucide-react';
import { interviewService, resumeService } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function InterviewPage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [form, setForm] = useState({
        targetRole: user?.targetRole || 'Full Stack Developer',
        difficulty: 'medium',
        questionCount: 5,
        resumeId: ''
    });
    const [resumes, setResumes] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        Promise.allSettled([resumeService.getHistory(), interviewService.getHistory()]).then(([resumeResult, historyResult]) => {
            if (resumeResult.status === 'fulfilled') {
                setResumes(resumeResult.value.data.data || []);
            }
            if (historyResult.status === 'fulfilled') {
                setHistory(historyResult.value.data.data || []);
            }
        });
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await interviewService.start({
                targetRole: form.targetRole,
                difficulty: form.difficulty,
                questionCount: Number(form.questionCount),
                resumeId: form.resumeId || undefined
            });
            navigate(`/interview-room/${response.data.data._id || response.data.data.id}`);
        } catch (submitError) {
            setError(submitError.response?.data?.message || 'Unable to start interview.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">Interview simulator</p>
                    <h2>Launch a session tuned to your role, difficulty, and resume context.</h2>
                    <p className="muted">
                        If you attach a resume analysis, the backend tries AI-generated questions first
                        and falls back gracefully to the internal question bank.
                    </p>
                </div>
            </section>

            <section className="grid-2">
                <form className="panel stack-md" onSubmit={handleSubmit}>
                    <div className="section-head">
                        <h3>Session setup</h3>
                    </div>

                    <label className="input-group">
                        <span>Target role</span>
                        <input value={form.targetRole} onChange={(event) => setForm({ ...form, targetRole: event.target.value })} required />
                    </label>

                    <div className="grid-split">
                        <label className="input-group">
                            <span>Difficulty</span>
                            <select className="select" value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value })}>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </label>

                        <label className="input-group">
                            <span>Question count</span>
                            <select className="select" value={form.questionCount} onChange={(event) => setForm({ ...form, questionCount: event.target.value })}>
                                <option value="3">3</option>
                                <option value="5">5</option>
                                <option value="7">7</option>
                                <option value="10">10</option>
                            </select>
                        </label>
                    </div>

                    <label className="input-group">
                        <span>Resume context</span>
                        <select className="select" value={form.resumeId} onChange={(event) => setForm({ ...form, resumeId: event.target.value })}>
                            <option value="">No resume context</option>
                            {resumes.map((resume, index) => (
                                <option key={resume._id || index} value={resume._id}>
                                    {resume.targetRole} · {resume.fileName || 'resume.txt'}
                                </option>
                            ))}
                        </select>
                    </label>

                    {error ? <div className="form-error">{error}</div> : null}

                    <button className="btn btn-primary" type="submit" disabled={loading}>
                        {loading ? 'Preparing...' : 'Start interview'}
                        <ArrowRight size={16} />
                    </button>
                </form>

                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>What this run adapts to</h3>
                    </div>
                    <div className="stack-sm">
                        <div className="feature-row">
                            <Layers3 size={18} />
                            <div>
                                <strong>Role-aware prompts</strong>
                                <span>Question generation respects your selected target role.</span>
                            </div>
                        </div>
                        <div className="feature-row">
                            <ShieldCheck size={18} />
                            <div>
                                <strong>AI answer evaluation</strong>
                                <span>Each answer is scored for relevance, completeness, and technical accuracy.</span>
                            </div>
                        </div>
                        <div className="feature-row">
                            <TimerReset size={18} />
                            <div>
                                <strong>Progressive review loop</strong>
                                <span>Session history and analytics update after completion.</span>
                            </div>
                        </div>
                    </div>
                </article>
            </section>

            <section className="panel">
                <div className="section-head">
                    <h3>Recent sessions</h3>
                </div>
                <div className="stack-sm">
                    {history.length ? history.map((session) => (
                        <div key={session._id || `${session.targetRole}-${session.startedAt}`} className="list-row">
                            <div>
                                <strong>{session.targetRole}</strong>
                                <span>{session.questionCount} questions · {session.status}</span>
                            </div>
                            <div className="align-right">
                                <strong>{session.overallScore || 0}</strong>
                                <span>{new Date(session.startedAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    )) : <div className="empty-state">No interview sessions yet.</div>}
                </div>
            </section>
        </div>
    );
}
