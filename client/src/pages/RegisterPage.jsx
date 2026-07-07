import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, Briefcase, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
    const navigate = useNavigate();
    const { register, loading, error, clearError } = useAuth();
    const [form, setForm] = useState({ name: '', email: '', password: '', targetRole: '' });

    const handleChange = (event) => {
        clearError();
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const success = await register(form.name, form.email, form.password, form.targetRole);
        if (success) {
            navigate('/dashboard');
        }
    };

    return (
        <div className="auth-shell">
            <section className="auth-hero">
                <div className="hero-badge">Launch a personalized prep workspace</div>
                <h1>Build your interview system around your target role.</h1>
                <p>
                    Your dashboard adapts to the role you want, the skill gaps in your resume,
                    and the signal from each interview session.
                </p>
            </section>

            <section className="auth-card">
                <h2>Create account</h2>
                <p>Set up your profile to unlock tailored interview flows.</p>

                <form className="form" onSubmit={handleSubmit}>
                    <label className="input-group">
                        <span>Name</span>
                        <div className="input-wrap">
                            <User size={16} />
                            <input name="name" value={form.name} onChange={handleChange} required />
                        </div>
                    </label>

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

                    <label className="input-group">
                        <span>Target role</span>
                        <div className="input-wrap">
                            <Briefcase size={16} />
                            <input
                                name="targetRole"
                                placeholder="Full Stack Developer"
                                value={form.targetRole}
                                onChange={handleChange}
                            />
                        </div>
                    </label>

                    {error ? <div className="form-error">{error}</div> : null}

                    <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                        {loading ? 'Creating account...' : 'Start preparing'}
                        <ArrowRight size={16} />
                    </button>
                </form>

                <p className="auth-switch">
                    Already registered? <Link to="/login">Sign in</Link>
                </p>
            </section>
        </div>
    );
}
