import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import fetch from 'node-fetch';

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'interviewiq-super-secret-jwt-key-2026';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true }));

// ── In-Memory Store ─────────────────────────────────────────────────────────
const db = {
  users: [],
  resumes: [],
  sessions: [],
  questions: []
};

// Seed demo user
const demoHash = await bcrypt.hash('demo123', 10);
db.users.push({
  id: 'user-demo',
  name: 'Alex Chen',
  email: 'demo@interviewiq.ai',
  password: demoHash,
  targetRole: 'Full Stack Engineer',
  createdAt: new Date().toISOString()
});

// ── Auth Middleware ─────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ── AI Service Proxy ────────────────────────────────────────────────────────
const callAI = async (endpoint, body) => {
  try {
    const res = await fetch(`${AI_SERVICE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) throw new Error(`AI service error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`AI call failed [${endpoint}]:`, err.message);
    return null;
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, targetRole } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password required' });
    if (db.users.find(u => u.email === email)) return res.status(409).json({ error: 'Email already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const user = { id: uuidv4(), name, email, password: hashed, targetRole: targetRole || 'Software Engineer', createdAt: new Date().toISOString() };
    db.users.push(user);
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, targetRole: user.targetRole } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, targetRole: user.targetRole } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', auth, (req, res) => {
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ id: user.id, name: user.name, email: user.email, targetRole: user.targetRole });
});

// ═══════════════════════════════════════════════════════════════════════════
// RESUME ROUTES
// ═══════════════════════════════════════════════════════════════════════════
app.post('/api/resume/analyze', auth, async (req, res) => {
  try {
    const { resumeText, targetRole } = req.body;
    if (!resumeText) return res.status(400).json({ error: 'Resume text required' });

    // Call AI service
    const analysis = await callAI('/ai/analyze-resume', { resumeText, targetRole: targetRole || 'Software Engineer' });
    if (!analysis) return res.status(503).json({ error: 'AI service unavailable' });

    const resume = {
      id: uuidv4(),
      userId: req.user.id,
      targetRole: targetRole || 'Software Engineer',
      rawText: resumeText,
      analysis,
      createdAt: new Date().toISOString()
    };
    db.resumes.push(resume);
    res.json(resume);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/resume/history', auth, (req, res) => {
  const resumes = db.resumes.filter(r => r.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(resumes);
});

app.get('/api/resume/:id', auth, (req, res) => {
  const resume = db.resumes.find(r => r.id === req.params.id && r.userId === req.user.id);
  if (!resume) return res.status(404).json({ error: 'Resume not found' });
  res.json(resume);
});

// ═══════════════════════════════════════════════════════════════════════════
// INTERVIEW ROUTES
// ═══════════════════════════════════════════════════════════════════════════
app.post('/api/interview/start', auth, async (req, res) => {
  try {
    const { targetRole, difficulty, interviewType, resumeId, personaId } = req.body;

    // Get resume context if provided
    let resumeContext = null;
    if (resumeId) {
      const resume = db.resumes.find(r => r.id === resumeId && r.userId === req.user.id);
      if (resume) resumeContext = resume.analysis;
    }

    // Generate questions via AI
    const result = await callAI('/ai/generate-questions', {
      targetRole,
      difficulty: difficulty || 'medium',
      interviewType: interviewType || 'mixed',
      resumeContext,
      personaId: personaId || 'faang'
    });

    if (!result) return res.status(503).json({ error: 'AI service unavailable' });

    const session = {
      id: uuidv4(),
      userId: req.user.id,
      targetRole,
      difficulty: difficulty || 'medium',
      interviewType: interviewType || 'mixed',
      personaId: personaId || 'faang',
      questions: result.questions,
      answers: [],
      evaluations: [],
      currentQuestionIndex: 0,
      status: 'in_progress',
      overallScore: null,
      startedAt: new Date().toISOString(),
      completedAt: null
    };
    db.sessions.push(session);
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/interview/:id', auth, (req, res) => {
  const session = db.sessions.find(s => s.id === req.params.id && s.userId === req.user.id);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json(session);
});

app.post('/api/interview/:id/answer', auth, async (req, res) => {
  try {
    const { answer, questionIndex } = req.body;
    const session = db.sessions.find(s => s.id === req.params.id && s.userId === req.user.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (session.status !== 'in_progress') return res.status(400).json({ error: 'Session not active' });

    const question = session.questions[questionIndex];
    if (!question) return res.status(400).json({ error: 'Invalid question index' });

    // Evaluate answer via AI
    const evaluation = await callAI('/ai/evaluate-answer', {
      question: question.text,
      answer,
      expectedTopics: question.expectedTopics,
      category: question.category,
      difficulty: question.difficulty,
      targetRole: session.targetRole
    });

    // Store answer and evaluation
    session.answers[questionIndex] = answer;
    session.evaluations[questionIndex] = evaluation;
    session.currentQuestionIndex = Math.max(session.currentQuestionIndex, questionIndex + 1);

    res.json({ evaluation, session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/interview/:id/complete', auth, async (req, res) => {
  try {
    const session = db.sessions.find(s => s.id === req.params.id && s.userId === req.user.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Calculate overall score
    const scores = session.evaluations.filter(Boolean).map(e => e.score || 0);
    session.overallScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    session.status = 'completed';
    session.completedAt = new Date().toISOString();
    session.duration = Math.round((new Date(session.completedAt) - new Date(session.startedAt)) / 1000);

    // Generate overall feedback
    const feedback = await callAI('/ai/generate-feedback', {
      questions: session.questions,
      answers: session.answers,
      evaluations: session.evaluations,
      targetRole: session.targetRole,
      overallScore: session.overallScore
    });
    session.feedback = feedback;

    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/interview/history/all', auth, (req, res) => {
  const sessions = db.sessions
    .filter(s => s.userId === req.user.id)
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  res.json(sessions);
});

// ═══════════════════════════════════════════════════════════════════════════
// VOICE INTERVIEW ROUTES (streaming AI conversation)
// ═══════════════════════════════════════════════════════════════════════════
app.post('/api/voice/turn', auth, async (req, res) => {
  try {
    const { sessionId, userTranscript, turnIndex, conversationHistory } = req.body;
    const session = db.sessions.find(s => s.id === sessionId && s.userId === req.user.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const result = await callAI('/ai/voice-turn', {
      userTranscript,
      turnIndex,
      conversationHistory,
      targetRole: session.targetRole,
      difficulty: session.difficulty,
      personaId: session.personaId,
      questions: session.questions
    });

    if (!result) return res.status(503).json({ error: 'AI service unavailable' });

    // Store turn data
    if (!session.voiceTurns) session.voiceTurns = [];
    session.voiceTurns.push({ user: userTranscript, ai: result.response, turnIndex });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// ROADMAP ROUTES
// ═══════════════════════════════════════════════════════════════════════════
app.post('/api/roadmap/generate', auth, async (req, res) => {
  try {
    const { targetRole, timeframe, resumeId } = req.body;
    const user = db.users.find(u => u.id === req.user.id);

    // Get latest resume analysis
    let skillData = null;
    if (resumeId) {
      const resume = db.resumes.find(r => r.id === resumeId && r.userId === req.user.id);
      if (resume) skillData = resume.analysis;
    } else {
      // use most recent
      const latest = db.resumes.filter(r => r.userId === req.user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      if (latest) skillData = latest.analysis;
    }

    // Get interview history for performance context
    const sessions = db.sessions.filter(s => s.userId === req.user.id && s.status === 'completed');
    const avgScore = sessions.length
      ? Math.round(sessions.reduce((a, b) => a + (b.overallScore || 0), 0) / sessions.length)
      : null;

    const roadmap = await callAI('/ai/generate-roadmap', {
      targetRole,
      timeframe: timeframe || '3 months',
      skillData,
      avgScore,
      sessionCount: sessions.length
    });

    if (!roadmap) return res.status(503).json({ error: 'AI service unavailable' });

    const saved = {
      id: uuidv4(),
      userId: req.user.id,
      targetRole,
      timeframe,
      roadmap,
      createdAt: new Date().toISOString()
    };
    // store (we can reuse resumes array or add roadmaps array)
    if (!db.roadmaps) db.roadmaps = [];
    db.roadmaps.push(saved);

    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// ANALYTICS ROUTES
// ═══════════════════════════════════════════════════════════════════════════
app.get('/api/analytics/dashboard', auth, (req, res) => {
  const sessions = db.sessions.filter(s => s.userId === req.user.id && s.status === 'completed');
  const resumes = db.resumes.filter(r => r.userId === req.user.id);

  const scores = sessions.map(s => s.overallScore || 0);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const bestScore = scores.length ? Math.max(...scores) : 0;

  // Weekly trend (last 7 sessions)
  const recent = sessions.slice(-7).map(s => ({
    date: s.completedAt?.split('T')[0],
    score: s.overallScore || 0,
    role: s.targetRole
  }));

  res.json({
    totalSessions: sessions.length,
    avgScore,
    bestScore,
    totalResumes: resumes.length,
    recentSessions: sessions.slice(-5).reverse(),
    weeklyTrend: recent,
    streak: Math.min(sessions.length, 7)
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═══════════════════════════════════════════════════════════════════════════
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'interviewiq-server', time: new Date().toISOString() }));
app.get('/api/ai/health', async (req, res) => {
  try {
    const r = await fetch(`${AI_SERVICE_URL}/health`, { signal: AbortSignal.timeout(3000) });
    const data = await r.json();
    res.json({ aiService: data });
  } catch {
    res.json({ aiService: { status: 'unavailable' } });
  }
});

app.listen(PORT, () => {
  console.log(`\n🚀 InterviewIQ Server running on http://localhost:${PORT}`);
  console.log(`📋 Demo credentials: demo@interviewiq.ai / demo123\n`);
});
