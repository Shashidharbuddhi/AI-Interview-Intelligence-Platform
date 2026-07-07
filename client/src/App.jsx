import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, BrainCircuit, FileText, LogOut, Menu, Mic, Radar, Sparkles, UserCircle2, X } from 'lucide-react';
import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ResumeUploadPage from './pages/ResumeUploadPage';
import InterviewPage from './pages/InterviewPage';
import InterviewRoom from './pages/InterviewRoom';
import CareerCoach from './pages/CareerCoach';
import AnalyticsPage from './pages/AnalyticsPage';
import SessionReviewPage from './pages/SessionReviewPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children }) {
    const { token } = useAuth();
    return token ? children : <Navigate to="/login" replace />;
}

function GuestRoute({ children }) {
    const { token } = useAuth();
    return token ? <Navigate to="/dashboard" replace /> : children;
}

function AppShell() {
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const navItems = [
        { to: '/dashboard', label: 'Mission Control', icon: Radar },
        { to: '/resume', label: 'Resume Lab', icon: FileText },
        { to: '/interview', label: 'Interview Simulator', icon: Mic },
        { to: '/coach', label: 'AI Coach', icon: BrainCircuit },
        { to: '/analytics', label: 'Performance', icon: BarChart3 },
        { to: '/profile', label: 'Candidate Memory', icon: UserCircle2 }
    ];

    const titleMap = {
        '/dashboard': 'Mission Control',
        '/resume': 'Resume Lab',
        '/interview': 'Interview Simulator',
        '/coach': 'AI Coach',
        '/analytics': 'Performance Center',
        '/profile': 'Candidate Memory'
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="shell">
            <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
                <div className="brand">
                    <div className="brand-mark">
                        <Sparkles size={18} />
                    </div>
                    <div>
                        <p>InterviewIQ</p>
                        <span>Adaptive hiring prep</span>
                    </div>
                    <button className="icon-btn mobile-only" onClick={() => setMobileNavOpen(false)} aria-label="Close menu">
                        <X size={18} />
                    </button>
                </div>

                <nav className="nav">
                    {navItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            onClick={() => setMobileNavOpen(false)}
                            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                        >
                            <Icon size={18} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="profile-card">
                        <UserCircle2 size={36} />
                        <div>
                            <strong>{user?.name || 'User'}</strong>
                            <span>{user?.targetRole || 'Exploring next role'}</span>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-block" onClick={handleLogout}>
                        <LogOut size={16} />
                        Sign out
                    </button>
                </div>
            </aside>

            <div className="content">
                <header className="topbar">
                    <div>
                        <p className="eyebrow">AI Interview Platform</p>
                        <h1>{titleMap[location.pathname] || 'InterviewIQ'}</h1>
                    </div>
                    <div className="topbar-actions">
                        <div className="status-pill">
                            <span className="status-dot" />
                            Backend + AI live workflow
                        </div>
                        <button className="icon-btn desktop-hidden" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
                            <Menu size={18} />
                        </button>
                    </div>
                </header>

                <main className="page-wrap">
                    <Routes>
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/resume" element={<ResumeUploadPage />} />
                        <Route path="/interview" element={<InterviewPage />} />
                        <Route path="/interview-room/:sessionId" element={<InterviewRoom />} />
                        <Route path="/interview/:sessionId" element={<SessionReviewPage />} />
                        <Route path="/coach" element={<CareerCoach />} />
                        <Route path="/analytics" element={<AnalyticsPage />} />
                        <Route path="/profile" element={<ProfilePage />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
                    <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
                    <Route path="/*" element={<ProtectedRoute><AppShell /></ProtectedRoute>} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
