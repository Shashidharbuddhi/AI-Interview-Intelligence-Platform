import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, BrainCircuit, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
    const navigate = useNavigate();
    const { login, loading, error, clearError } = useAuth();
    const [form, setForm] = useState({ email: '', password: '' });

    const handleChange = (event) => {
        clearError();
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const success = await login(form.email, form.password);
        if (success) {
            navigate('/dashboard');
        }
    };

    return (
        <div className="auth-shell">
            <section className="auth-hero">
                <div className="hero-badge">New frontend, same backend intelligence</div>
                <h1>Run realistic interview prep with adaptive AI guidance.</h1>
                <p>
                    Track your progress, analyze your resume, simulate role-based interviews,
                    and use AI coaching on top of your real application data.
                </p>
                <div className="hero-grid">
                    <article>
                        <strong>Resume intelligence</strong>
                        <span>Skill-gap mapping tied to target roles.</span>
                    </article>
                    <article>
                        <strong>Interactive interviews</strong>
                        <span>Live answer scoring with progression-aware review.</span>
                    </article>
                    <article>
                        <strong>AI coach lane</strong>
                        <span>Practical next steps powered by your metrics.</span>
                    </article>
                </div>
            </section>

            <section className="auth-card">
                <div className="auth-brand">
                    <div className="brand-mark"><BrainCircuit size={18} /></div>
                    <span>InterviewIQ</span>
                </div>
                <h2>Welcome back</h2>
                <p>Sign in to continue your preparation cycle.</p>

                <form className="form" onSubmit={handleSubmit}>
                    <label className="input-group">
                        <span>Email</span>
                        <div className="input-wrap">
                            <Mail size={16} />
                            <input name="email" type="email" value={form.email} onChange={handleChange} required />
                        </div>
                    </label>

                    <label className="input-group">
                        <span>Password</span>
                        <div className="input-wrap">
                            <Lock size={16} />
                            <input name="password" type="password" value={form.password} onChange={handleChange} required />
                        </div>
                    </label>

                    {error ? <div className="form-error">{error}</div> : null}

                    <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                        {loading ? 'Signing in...' : 'Enter platform'}
                        <ArrowRight size={16} />
                    </button>
                </form>

                <p className="auth-switch">
                    New here? <Link to="/register">Create an account</Link>
                </p>
            </section>
        </div>
    );
}
