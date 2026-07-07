# 🎤 InterviewIQ Elite — AI-Powered Interview Platform

A fully functional, production-grade AI interview platform with **real voice conversations**, **LLM-based evaluation**, and **personalized learning roadmaps**.

---

## ✨ Features

### 🎤 Voice AI Interview
- **Real-time voice conversation** with AI interviewer
- Browser-native **Speech-to-Text** (Web Speech API) for capturing your answers
- Browser-native **Text-to-Speech** for the AI to speak questions aloud
- **4 interviewer personas**: FAANG engineer, Startup CTO, HR Director, Principal SysDesign
- **Dynamic follow-up questions** — AI responds contextually, probes shallow answers
- Full **post-interview analysis**: verdict, strengths, improvements, next steps

### 📄 Resume Intelligence
- Paste resume text → Claude analyzes it deeply
- **ATS compatibility score**, **role match %**, **experience & impact scores**
- **Matched / partial / missing skills** breakdown
- **Prioritized improvement suggestions** with examples and impact

### 💬 Text Interview
- AI-generates 6 tailored questions per role/difficulty
- **Multi-dimensional evaluation**: relevance, completeness, technical accuracy, communication
- Per-question scores + ideal answer outlines
- Full session feedback with verdict

### 🗺️ Learning Roadmap
- Phase-by-phase study plan based on your target role + skill gaps
- **Week-by-week tasks**, resources, mini projects, and interview practice
- **Interview readiness progression chart**
- Milestones + critical resources list

### 📊 Analytics
- Session history with scores, roles, dates
- Score trend visualization
- Performance statistics

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│  React + Vite   │────▶│  Node.js/Express │────▶│  Python FastAPI     │
│  Port: 5173     │     │  Port: 5000       │     │  Port: 8000         │
│                 │     │                   │     │  (Claude claude-opus-4-5)  │
│ Voice Interview │     │ Auth (JWT)        │     │                     │
│ Text Interview  │     │ Sessions          │     │ /ai/voice-turn      │
│ Resume Upload   │     │ Resume history    │     │ /ai/analyze-resume  │
│ Analytics       │     │ Analytics         │     │ /ai/evaluate-answer │
│ Roadmap         │     │ Roadmap           │     │ /ai/generate-*      │
└─────────────────┘     └──────────────────┘     └─────────────────────┘
                                │
                         In-Memory Store
                         (MongoDB-ready)
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+**
- **Python 3.10+**
- **Anthropic API Key** (get one at console.anthropic.com)

### 1. One-Command Start

```bash
cd interviewiq

# Set your API key
export ANTHROPIC_API_KEY=sk-ant-your-key-here

# Run everything
chmod +x start.sh && ./start.sh
```

### 2. Manual Start (3 terminals)

**Terminal 1 — AI Service:**
```bash
cd ai-service
pip install -r requirements.txt --break-system-packages
export ANTHROPIC_API_KEY=sk-ant-your-key-here
uvicorn main:app --port 8000 --reload
```

**Terminal 2 — Backend:**
```bash
cd server
npm install
node server.js
```

**Terminal 3 — Frontend:**
```bash
cd client
npm install
npm run dev
```

### 3. Open in browser
```
http://localhost:5173
```

**Demo credentials:**
- Email: `demo@interviewiq.ai`
- Password: `demo123`

---

## 🎤 Voice Interview Guide

1. Go to **Voice Interview** in the sidebar
2. Select an **interviewer persona** (e.g., FAANG Tech Lead)
3. Choose your **role, type, and difficulty**
4. Click **"Start Live Interview"**
5. The AI interviewer will speak their opening question
6. Click **🎤** to record your voice answer, OR type in the text box
7. Click **Submit Answer** — AI processes and responds
8. Continue for 6-8 turns until the AI concludes
9. Click **"Get Feedback"** for your full analysis

> **Browser note:** Works best in **Chrome** or **Edge**. Firefox requires enabling `media.webspeech.synth.enabled` in `about:config`.

---

## ⚙️ Configuration

### server/.env
```env
PORT=5000
JWT_SECRET=your-secret-key
AI_SERVICE_URL=http://localhost:8000
```

### ai-service/.env
```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
PORT=8000
```

---

## 📁 Project Structure

```
interviewiq/
├── start.sh                 # One-command startup
├── server/
│   ├── server.js            # Express API (all routes)
│   ├── .env                 # Server config
│   └── package.json
├── ai-service/
│   ├── main.py              # FastAPI + Claude AI service
│   ├── .env                 # AI service config (add API key here)
│   └── requirements.txt
└── client/
    ├── src/
    │   ├── App.jsx           # Router + auth
    │   ├── index.css         # Global styles
    │   ├── pages/
    │   │   ├── AuthPage.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── VoiceInterview.jsx  ← Core feature
    │   │   ├── Resume.jsx
    │   │   ├── TextInterview.jsx
    │   │   ├── Analytics.jsx
    │   │   └── Roadmap.jsx
    │   ├── components/
    │   │   ├── Layout.jsx    # Sidebar + notifications
    │   │   └── UI.jsx        # Shared components
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   └── services/
    │       └── api.js        # All API calls
    ├── vite.config.js
    └── package.json
```

---

## 🔧 Troubleshooting

| Issue | Solution |
|-------|----------|
| AI service 503 | Check `ANTHROPIC_API_KEY` is set in `ai-service/.env` |
| Mic not working | Allow microphone in browser settings |
| CORS error | Make sure backend is on port 5000 |
| No voices for TTS | Chrome loads voices async; wait 1-2s after page load |
| Speech not recognized | Speak clearly; try Chrome; type as fallback |

---

## 🛣️ Extending

- **Add MongoDB**: Replace in-memory `db` in `server.js` with Mongoose models
- **Streaming responses**: Use Anthropic's streaming API for real-time AI text
- **ElevenLabs TTS**: Replace Web Speech with ElevenLabs for premium voices
- **Deepgram STT**: Replace Web Speech API with Deepgram for better accuracy
- **Docker**: `docker-compose.yml` ready to add containers per service
