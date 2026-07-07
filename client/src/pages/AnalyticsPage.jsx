import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { analyticsService } from '../services/api';

export default function AnalyticsPage() {
    const [trends, setTrends] = useState([]);
    const [skills, setSkills] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.allSettled([analyticsService.getTrends(), analyticsService.getSkills()]).then(([trendResult, skillResult]) => {
            if (trendResult.status === 'fulfilled') {
                const trendData = trendResult.value.data.data || [];
                setTrends(trendData.map((item, index) => ({
                    name: `S${index + 1}`,
                    overallScore: item.overallScore || item.score || 0,
                    technical: item.categoryScores?.technical || 0,
                    behavioral: item.categoryScores?.behavioral || 0,
                    systemDesign: item.categoryScores?.systemDesign || 0
                })));
            }
            if (skillResult.status === 'fulfilled') {
                setSkills(skillResult.value.data.data);
            }
            setLoading(false);
        });
    }, []);

    if (loading) {
        return <div className="panel loading-state">Loading analytics...</div>;
    }

    const categoryData = skills ? Object.entries(skills.categoryAverages || {}).map(([key, value]) => ({
        category: key,
        score: value
    })) : [];
    const radarData = skills?.radar || [];

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">Performance center</p>
                    <h2>Track score direction and category strength over time.</h2>
                    <p className="muted">These charts are driven directly from your saved backend analytics.</p>
                </div>
            </section>

            <section className="grid-2">
                <article className="panel chart-panel">
                    <div className="section-head">
                        <h3>Score trend</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={trends}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                            <XAxis dataKey="name" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip />
                            <Line type="monotone" dataKey="overallScore" stroke="#f59e0b" strokeWidth={3} />
                        </LineChart>
                    </ResponsiveContainer>
                </article>

                <article className="panel chart-panel">
                    <div className="section-head">
                        <h3>Category performance</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={categoryData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                            <XAxis dataKey="category" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip />
                            <Bar dataKey="score" fill="#14b8a6" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </article>
            </section>

            <section className="grid-2">
                <article className="panel chart-panel">
                    <div className="section-head">
                        <h3>Skill radar</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <RadarChart data={radarData}>
                            <PolarGrid stroke="rgba(255,255,255,0.12)" />
                            <PolarAngleAxis dataKey="skill" stroke="#94a3b8" />
                            <Radar dataKey="score" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.35} />
                        </RadarChart>
                    </ResponsiveContainer>
                </article>

                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Tracked areas</h3>
                    </div>
                    <div className="insight-card">
                        <span>Strong areas</span>
                        <strong>{(skills?.strongAreas || []).join(', ') || 'No strengths tracked yet'}</strong>
                    </div>
                    <div className="insight-card warning">
                        <span>Weak areas</span>
                        <strong>{(skills?.weakAreas || []).join(', ') || 'No weak areas tracked yet'}</strong>
                    </div>
                </article>
            </section>
        </div>
    );
}
