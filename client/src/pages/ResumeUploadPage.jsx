import { useEffect, useState } from 'react';
import { FileUp, Sparkles, Target, ScanSearch } from 'lucide-react';
import { resumeService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const starterText = `Paste your resume text here. Include responsibilities, projects, technologies, measurable outcomes, and your recent experience.`;

export default function ResumeUploadPage() {
    const { user } = useAuth();
    const [resumeText, setResumeText] = useState(starterText);
    const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
    const [resumeFile, setResumeFile] = useState(null);
    const [history, setHistory] = useState([]);
    const [result, setResult] = useState(null);
    const [jobDescriptionText, setJobDescriptionText] = useState('');
    const [jobDescriptionFile, setJobDescriptionFile] = useState(null);
    const [matchResult, setMatchResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        resumeService.getHistory()
            .then((response) => setHistory(response.data.data || []))
            .catch(() => setHistory([]));
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            let payload;
            if (resumeFile) {
                payload = new FormData();
                payload.append('targetRole', targetRole);
                payload.append('resumeFile', resumeFile);
                if (resumeText.trim() && resumeText !== starterText) {
                    payload.append('resumeText', resumeText);
                }
            } else {
                payload = {
                    resumeText,
                    targetRole,
                    fileName: `resume-${Date.now()}.txt`
                };
            }

            const saved = await resumeService.upload(payload);
            setResult({
                saved: saved.data.data,
                preview: null
            });
            setHistory((current) => [saved.data.data, ...current]);
        } catch (submitError) {
            setError(submitError.response?.data?.message || 'Resume analysis failed.');
        } finally {
            setLoading(false);
        }
    };

    const analysis = result?.preview || result?.saved;
    const gap = analysis?.skill_gap || analysis?.skillGapAnalysis;
    const extractedSkills = analysis?.extracted_skills || analysis?.extractedSkills || [];

    const handleMatch = async () => {
        if (!analysis?._id || (!jobDescriptionText.trim() && !jobDescriptionFile)) {
            return;
        }
        setLoading(true);
        setError('');
        try {
            const payload = new FormData();
            payload.append('resumeId', analysis._id);
            payload.append('targetRole', targetRole);
            if (jobDescriptionText.trim()) payload.append('jobDescriptionText', jobDescriptionText);
            if (jobDescriptionFile) payload.append('jobDescriptionFile', jobDescriptionFile);
            const response = await resumeService.matchJobDescription(payload);
            setMatchResult(response.data.data);
        } catch (submitError) {
            setError(submitError.response?.data?.message || 'Job description matching failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="stack-lg">
            <section className="hero-panel compact">
                <div>
                    <p className="eyebrow">Resume intelligence</p>
                    <h2>Analyze your resume against the role you actually want.</h2>
                    <p className="muted">
                        The backend stores the upload, while the AI service generates a live
                        interpretation of matched skills, missing skills, and role fit.
                    </p>
                </div>
            </section>

            <section className="grid-2">
                <form className="panel stack-md" onSubmit={handleSubmit}>
                    <div className="section-head">
                        <h3>Resume input</h3>
                        <span className="chip chip-accent">Node API + AI</span>
                    </div>

                    <label className="input-group">
                        <span>Target role</span>
                        <div className="input-wrap">
                            <Target size={16} />
                            <input value={targetRole} onChange={(event) => setTargetRole(event.target.value)} required />
                        </div>
                    </label>

                    <label className="input-group">
                        <span>Resume text</span>
                        <textarea
                            className="textarea"
                            rows="16"
                            value={resumeText}
                            onChange={(event) => setResumeText(event.target.value)}
                            required={!resumeFile}
                        />
                    </label>

                    <label className="input-group">
                        <span>Or upload a PDF resume</span>
                        <input
                            type="file"
                            accept="application/pdf"
                            onChange={(event) => setResumeFile(event.target.files?.[0] || null)}
                        />
                    </label>

                    {error ? <div className="form-error">{error}</div> : null}

                    <button className="btn btn-primary" type="submit" disabled={loading}>
                        <FileUp size={16} />
                        {loading ? 'Analyzing...' : 'Analyze resume'}
                    </button>
                </form>

                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Analysis output</h3>
                        <Sparkles size={18} />
                    </div>
                    {analysis ? (
                        <>
                            <div className="progress-shell">
                                <div className="progress-meta">
                                    <span>Overall role match</span>
                                    <strong>{Math.round(gap?.overall_match || gap?.overallMatch || 0)}%</strong>
                                </div>
                                <div className="progress-bar">
                                    <div style={{ width: `${Math.round(gap?.overall_match || gap?.overallMatch || 0)}%` }} />
                                </div>
                            </div>

                            <div>
                                <p className="section-label">Extracted skills</p>
                                <div className="tag-row">
                                    {extractedSkills.map((skill) => (
                                        <span className="tag" key={skill.name || skill}>
                                            {skill.name || skill}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="grid-split">
                                <div className="insight-card">
                                    <span>Matched skills</span>
                                    <strong>{(gap?.matched_skills || gap?.matchedSkills || []).join(', ') || 'None yet'}</strong>
                                </div>
                                <div className="insight-card warning">
                                    <span>Missing skills</span>
                                    <strong>{(gap?.missing_skills || gap?.missingSkills || []).join(', ') || 'No critical gaps'}</strong>
                                </div>
                            </div>
                            {result?.saved?.parsedDocument ? (
                                <div className="insight-card">
                                    <span>PDF parsing</span>
                                    <strong>
                                        {result.saved.parsedDocument.file_name || result.saved.parsedDocument.fileName} ·
                                        {' '}
                                        {result.saved.parsedDocument.page_count || result.saved.parsedDocument.pageCount || 0} pages
                                    </strong>
                                </div>
                            ) : null}
                        </>
                    ) : (
                        <div className="empty-state">Run an analysis to see extracted skills and role fit.</div>
                    )}
                </article>
            </section>

            <section className="grid-2">
                <article className="panel stack-md">
                    <div className="section-head">
                        <h3>Resume vs JD matching</h3>
                        <ScanSearch size={18} />
                    </div>
                    <label className="input-group">
                        <span>Job description text</span>
                        <textarea className="textarea" rows="12" value={jobDescriptionText} onChange={(event) => setJobDescriptionText(event.target.value)} />
                    </label>
                    <label className="input-group">
                        <span>Or upload a JD file</span>
                        <input type="file" onChange={(event) => setJobDescriptionFile(event.target.files?.[0] || null)} />
                    </label>
                    <button className="btn btn-primary" type="button" disabled={!analysis?._id || loading} onClick={handleMatch}>
                        Match against JD
                    </button>
                </article>

                <article className="panel stack-md">
                    <div className="section-head"><h3>ATS fit output</h3></div>
                    {matchResult?.latestResumeMatch ? (
                        <>
                            <div className="progress-shell">
                                <div className="progress-meta">
                                    <span>ATS match</span>
                                    <strong>{matchResult.latestResumeMatch.atsMatchScore}%</strong>
                                </div>
                                <div className="progress-bar"><div style={{ width: `${matchResult.latestResumeMatch.atsMatchScore}%` }} /></div>
                            </div>
                            <div className="progress-shell">
                                <div className="progress-meta">
                                    <span>Skill match</span>
                                    <strong>{matchResult.latestResumeMatch.skillMatchPercentage}%</strong>
                                </div>
                                <div className="progress-bar"><div style={{ width: `${matchResult.latestResumeMatch.skillMatchPercentage}%` }} /></div>
                            </div>
                            <div className="grid-split">
                                <div className="insight-card">
                                    <span>Strong skills</span>
                                    <strong>{matchResult.latestResumeMatch.strongSkills.join(', ') || 'No strong skills yet'}</strong>
                                </div>
                                <div className="insight-card warning">
                                    <span>Missing skills</span>
                                    <strong>{matchResult.latestResumeMatch.missingSkills.join(', ') || 'No major gaps found'}</strong>
                                </div>
                            </div>
                            <div className="mini-list">
                                {(matchResult.latestResumeMatch.suggestedResumeImprovements || []).map((item) => <span key={item}>{item}</span>)}
                            </div>
                        </>
                    ) : <div className="empty-state">Analyze a resume, then run semantic JD matching.</div>}
                </article>
            </section>

            <section className="panel">
                <div className="section-head">
                    <h3>Analysis history</h3>
                </div>
                <div className="stack-sm">
                    {history.length ? history.map((item, index) => (
                        <div className="list-row" key={item._id || `${item.fileName}-${index}`}>
                            <div>
                                <strong>{item.targetRole}</strong>
                                <span>{item.fileName || 'resume.txt'}</span>
                            </div>
                            <div className="align-right">
                                <strong>{item.skillGapAnalysis?.overallMatch || 0}%</strong>
                                <span>{new Date(item.analyzedAt || item.createdAt || Date.now()).toLocaleDateString()}</span>
                            </div>
                        </div>
                    )) : <div className="empty-state">No uploaded resumes yet.</div>}
                </div>
            </section>
        </div>
    );
}
