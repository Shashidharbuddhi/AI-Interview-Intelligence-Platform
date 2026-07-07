import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Award, BrainCircuit, Sparkles } from 'lucide-react';
import { aiInterviewService, interviewService } from '../services/api';

export default function SessionReviewPage() {
    const { sessionId } = useParams();
    const [session, setSession] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;

        async function load() {
            try {
                const sessionRes = await interviewService.getSession(sessionId);
                if (!active) {
                    return;
                }
                const sessionData = sessionRes.data.data;
                setSession(sessionData);

                const feedbackRes = await aiInterviewService.generateFeedback({
                    session_id: sessionId,
                    target_role: sessionData.targetRole,
                    questions: sessionData.questions,
                    overall_score: sessionData.overallScore || 0
                });

                if (active) {
                    setFeedback(feedbackRes.data);
                }
            } catch {
                if (active) {
                    setError('Unable to load session review.');
                }
            }
        }

        load();
        return () => {
            active = false;
        };
    }, [sessionId]);

    if (!session) {
        return <div className="panel loading-state">Loading review...</div>;
    }

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">Session review</p>
                    <h2>{session.targetRole} session completed</h2>
                    <p className="muted">Review the persisted session data and the AI-generated wrap-up together.</p>
                </div>
                <div className="hero-stat-card small">
                    <strong>{session.overallScore || 0}</strong>
                    <p>Overall score</p>
                </div>
            </section>

            {error ? <div className="panel error-banner">{error}</div> : null}

            <section className="grid-2">
                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Session performance</h3>
                        <Award size={18} />
                    </div>
                    {session.questions.map((question, index) => (
                        <div className="feedback-card" key={question.questionId || index}>
                            <strong>Q{index + 1}: {question.text}</strong>
                            <span>Score {question.evaluation?.score || 0}</span>
                            <p>{question.evaluation?.feedback || 'No feedback recorded.'}</p>
                        </div>
                    ))}
                </article>

                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>AI summary</h3>
                        <BrainCircuit size={18} />
                    </div>
                    {feedback ? (
                        <>
                            <div className="insight-card">
                                <Sparkles size={16} />
                                <strong>{feedback.summary}</strong>
                            </div>
                            <div className="mini-list">
                                {(feedback.recommendations || []).map((item) => (
                                    <span key={item}>{item}</span>
                                ))}
                            </div>
                            {!!feedback.strengths?.length && (
                                <div className="tag-row">
                                    {feedback.strengths.map((item) => <span className="tag" key={item}>{item}</span>)}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="empty-state">AI feedback is still loading.</div>
                    )}
                </article>
            </section>
        </div>
    );
}
