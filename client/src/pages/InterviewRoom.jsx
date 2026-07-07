import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import { interviewService } from '../services/api';

export default function InterviewRoom() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const [session, setSession] = useState(null);
    const [answer, setAnswer] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [completing, setCompleting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        interviewService.getSession(sessionId)
            .then((response) => setSession(response.data.data))
            .catch(() => setError('Unable to load interview session.'));
    }, [sessionId]);

    const currentIndex = session?.currentQuestionIndex || 0;
    const questions = session?.questions || [];
    const currentQuestion = questions[currentIndex];
    const answeredCount = useMemo(
        () => questions.filter((item) => item.userAnswer).length,
        [questions]
    );

    const submitAnswer = async () => {
        if (!currentQuestion || answer.trim().length < 10) {
            setError('Please enter a more complete answer before submitting.');
            return;
        }

        try {
            setSubmitting(true);
            setError('');
            const response = await interviewService.submitAnswer(sessionId, {
                answer,
                questionIndex: currentIndex
            });

            const updatedQuestions = [...questions];
            updatedQuestions[currentIndex] = {
                ...updatedQuestions[currentIndex],
                userAnswer: answer,
                evaluation: response.data.data.evaluation
            };

            const nextIndex = response.data.data.nextQuestionIndex;
            setSession((current) => ({
                ...current,
                questions: updatedQuestions,
                currentQuestionIndex: nextIndex
            }));
            setAnswer('');
        } catch (submitError) {
            setError(submitError.response?.data?.message || 'Answer submission failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const completeSession = async () => {
        try {
            setCompleting(true);
            await interviewService.complete(sessionId);
            navigate(`/interview/${sessionId}`);
        } catch {
            setError('Unable to complete session.');
        } finally {
            setCompleting(false);
        }
    };

    if (!session) {
        return <div className="panel loading-state">Loading interview room...</div>;
    }

    const allQuestionsAnswered = currentIndex >= questions.length;

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">Live interview room</p>
                    <h2>{session.targetRole} simulation in progress</h2>
                    <p className="muted">
                        Move one question at a time and review AI scoring after each answer.
                    </p>
                </div>
                <div className="hero-stat-card small">
                    <strong>{answeredCount}/{questions.length}</strong>
                    <p>Questions answered</p>
                </div>
            </section>

            {error ? <div className="panel error-banner">{error}</div> : null}

            <section className="grid-2">
                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Question track</h3>
                    </div>
                    <div className="stack-sm">
                        {questions.map((question, index) => (
                            <div key={question.questionId || index} className={`question-step ${index === currentIndex ? 'active' : ''} ${question.userAnswer ? 'done' : ''}`}>
                                <div className="step-index">{index + 1}</div>
                                <div>
                                    <strong>{question.category || 'technical'}</strong>
                                    <span>{question.difficulty || 'medium'}</span>
                                </div>
                                {question.userAnswer ? <CheckCircle2 size={16} /> : null}
                            </div>
                        ))}
                    </div>
                </article>

                <article className="panel stack-md">
                    {allQuestionsAnswered ? (
                        <>
                            <div className="section-head">
                                <h3>Ready to finalize</h3>
                            </div>
                            <p className="muted">All questions have been answered. Complete the session to generate your review and update analytics.</p>
                            <button className="btn btn-primary" onClick={completeSession} disabled={completing}>
                                {completing ? 'Completing...' : 'Complete session'}
                                <ChevronRight size={16} />
                            </button>
                        </>
                    ) : (
                        <>
                            <div className="section-head">
                                <h3>Current question</h3>
                                <span className="chip chip-accent">{currentQuestion?.difficulty || 'medium'}</span>
                            </div>
                            <div className="question-card">
                                <p>{currentQuestion?.text}</p>
                            </div>
                            <textarea
                                className="textarea"
                                rows="10"
                                value={answer}
                                onChange={(event) => setAnswer(event.target.value)}
                                placeholder="Type your answer with structure, tradeoffs, and examples..."
                            />
                            <button className="btn btn-primary" onClick={submitAnswer} disabled={submitting}>
                                {submitting ? <Loader2 className="spin" size={16} /> : 'Submit answer'}
                            </button>
                        </>
                    )}
                </article>
            </section>

            <section className="panel">
                <div className="section-head">
                    <h3>Answer feedback</h3>
                </div>
                <div className="stack-sm">
                    {questions.filter((question) => question.evaluation).length ? (
                        questions.filter((question) => question.evaluation).map((question, index) => (
                            <div className="feedback-card" key={`feedback-${index}`}>
                                <strong>Q{index + 1}: {question.text}</strong>
                                <span>Score {question.evaluation.score}</span>
                                <p>{question.evaluation.feedback}</p>
                            </div>
                        ))
                    ) : (
                        <div className="empty-state">Submit an answer to see evaluation feedback here.</div>
                    )}
                </div>
            </section>
        </div>
    );
}
