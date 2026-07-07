# InterviewIQ: Production-Grade AI Interview Coach

InterviewIQ is an upgraded MERN + AI Interview Intelligence Platform that now behaves like a real interview preparation product instead of a thin ChatGPT wrapper. It keeps candidate memory across sessions, performs semantic resume-to-job matching, adapts interview difficulty, evaluates answers in depth, and uses a lightweight RAG workflow to ground recommendations.

## Highlights

- Semantic resume vs job description matching with ATS-style scoring
- Persistent candidate profile with strengths, weaknesses, progress, and history
- Adaptive AI interview coach driven by resume, gaps, and prior performance
- Rich answer evaluation with score, feedback, model answer, and resources
- Dynamic learning roadmap inputs from interviews and profile signals
- Dashboard with readiness, ATS match, radar skills, weekly progress, and recommendations
- Layered backend architecture across React, Express, MongoDB, and FastAPI

## Architecture

```text
client/ (React + Vite)
  -> server/ (Express REST API)
      -> MongoDB
      -> ai-service/ (FastAPI AI microservice)
```

### Responsibilities

- `client/`
  Product UI, charts, auth state, dashboard, resume lab, analytics, candidate profile.
- `server/`
  Authentication, validation, persistence, analytics aggregation, profile memory, API orchestration.
- `ai-service/`
  Resume analysis, semantic skill extraction, resume-JD matching, adaptive question generation, answer evaluation, lightweight RAG.

## Core features

### 1. Resume vs Job Description matching

- Upload or paste a resume
- Paste or upload a job description
- Extract skills from both documents
- Compute semantic similarity and ATS-style match
- Return:
  - ATS match score
  - skill match percentage
  - missing skills
  - strong skills
  - suggested resume improvements

### 2. Persistent candidate profile

The platform stores long-term context in `CandidateProfile`:

- uploaded resumes
- analyzed job descriptions
- interview sessions
- strong areas
- weak areas
- completed learning topics
- active skills
- progress history
- readiness and ATS snapshots

### 3. AI interview coach

Question generation can use:

- resume analysis
- missing skills
- target role
- target company
- prior weak areas
- recent interview readiness

Supported categories include:

- technical
- behavioral
- system design
- follow-up

### 4. AI answer evaluation

Each answer can be evaluated for:

- technical correctness
- completeness
- relevance
- communication quality
- confidence
- missing concepts

Generated output includes:

- score
- feedback
- strengths
- improvements
- model answer
- recommended learning resources

### 5. Adaptive roadmap and recommendations

Roadmaps and recommendations can evolve based on:

- missing skills
- weak interview areas
- uploaded resumes
- target company and role

## Project structure

```text
ai-interview-platform/
├── client/
│   ├── src/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
├── ai-service/
│   ├── app/
│   │   ├── data/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── services/
│   │   └── utils/
├── stress-test/
├── docker-compose.yml
└── README.md
```

## Key models

- `User`
- `CandidateProfile`
- `Resume`
- `JobDescription`
- `InterviewSession`
- `Score`
- `Roadmap`

## Main API endpoints

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Resume

- `POST /api/resume/upload`
- `POST /api/resume/match`
- `GET /api/resume/history`
- `GET /api/resume/:id`
- `GET /api/resume/:id/skill-gap`

### Interview

- `POST /api/interview/start`
- `POST /api/interview/:sessionId/answer`
- `POST /api/interview/:sessionId/complete`
- `GET /api/interview/history`
- `GET /api/interview/:sessionId`

### Analytics and profile

- `GET /api/analytics/dashboard`
- `GET /api/analytics/trends`
- `GET /api/analytics/skills`
- `GET /api/profile/me`
- `GET /api/profile/history`

### Roadmap

- `POST /api/roadmap/generate`
- `GET /api/roadmap/active`
- `PATCH /api/roadmap/:roadmapId/modules/:moduleId`

## AI workflow

### Resume analysis flow

```text
Resume input
-> skill extraction
-> semantic relationship inference
-> role-fit analysis
-> stored resume score + candidate profile update
```

### Resume vs JD flow

```text
Resume + JD
-> extract semantic skills from both
-> compare with cosine-style similarity + relationship-aware matching
-> compute ATS fit
-> persist latest match
-> expose dashboard insights
```

### Interview loop

```text
Candidate profile + latest resume
-> adaptive question generation
-> answer evaluation
-> missing concepts + resources
-> session and score persistence
-> profile weak/strong area update
```

### RAG flow

```text
User context or interview topic
-> retrieve relevant prep documents from local knowledge base
-> pass grounded context into question generation or evaluation
-> return more targeted output
```

## Security and production-readiness

- JWT access tokens
- refresh tokens
- password hashing with `bcryptjs`
- role-based authorization support
- input validation with `Joi`
- rate limiting with `express-rate-limit`
- `helmet`
- CORS configuration
- memory-based secure upload handling
- environment-based configuration

## Scalability direction

The codebase is structured so it can grow toward higher scale. The next production steps would be:

- Redis caching
- background job queues for resume processing
- persistent vector database such as FAISS, Chroma, or Pinecone
- object storage for uploaded files
- horizontal scaling for API and AI services
- centralized logging and tracing
- better frontend code-splitting

## Local setup

### Prerequisites

- Node.js 18+
- Python 3.10+
- MongoDB

### 1. Install backend dependencies

```bash
cd server
npm install
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

### 3. Install AI service dependencies

```bash
cd ai-service
pip install -r requirements.txt
```

### 4. Configure environment variables

Create local `.env` files as needed.

#### Example backend variables

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=change_me
JWT_EXPIRE=7d
JWT_REFRESH_EXPIRE=30d
MONGODB_URI=mongodb://localhost:27017/ai-interview-platform
AI_SERVICE_URL=http://localhost:8000
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
REDIS_URL=redis://localhost:6379
```

#### Example AI service variables

```env
AI_SERVICE_PORT=8000
LOG_LEVEL=info
AI_PROVIDER=local
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
VECTOR_DB_URL=http://localhost:6333
REDIS_URL=redis://localhost:6379
GROQ_MODEL=llama3-8b-8192
```

### 5. Start services

Backend:

```bash
cd server
npm run dev
```

AI service:

```bash
cd ai-service
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd client
npm run dev
```

### 6. Docker

```bash
docker-compose up --build
```

## Verification

Validated after the recent architecture upgrade:

- server-side Node syntax checks
- Python compile checks for updated AI modules
- successful Vite production build

## Trade-offs

- The current semantic similarity implementation is lightweight and embedding-friendly, but not yet backed by a hosted vector store.
- The RAG layer currently uses a local knowledge base for portability and easier setup.
- Refresh tokens are persisted simply and could be hardened further with rotation and hashing.

## Future improvements

- Replace lightweight semantic vectors with `sentence-transformers`
- Add background workers for resume parsing and AI jobs
- Add persistent vector storage
- Add admin/recruiter views
- Add deeper automated test coverage
