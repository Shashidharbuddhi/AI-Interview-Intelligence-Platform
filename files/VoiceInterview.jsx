import { useState, useEffect, useRef, useCallback } from 'react'
import { interviewAPI } from '../services/api.js'
import { ScoreRing, Dots, Spinner, scoreLabel } from '../components/UI.jsx'
import { useNotify } from '../components/Layout.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const PERSONAS = [
  { id: 'faang', name: 'Sarah Chen', title: 'Senior Staff Engineer', company: 'Google', emoji: '🏢', style: 'Rigorous, deep technical, algorithmic' },
  { id: 'startup', name: 'Marcus Rivera', title: 'CTO', company: 'Series-A Startup', emoji: '🚀', style: 'Pragmatic, execution-focused, direct' },
  { id: 'behavioral', name: 'Dr. Priya Patel', title: 'VP of People', company: 'Fortune 500', emoji: '🤝', style: 'STAR method, culture fit, leadership' },
  { id: 'sysdesign', name: 'Alex Thompson', title: 'Principal Engineer', company: 'Meta', emoji: '🏗️', style: 'System design, scale, trade-offs' },
]

const ROLES = ['Frontend Engineer', 'Backend Engineer', 'Full Stack Engineer', 'ML Engineer', 'System Design Engineer', 'DevOps Engineer']

export default function VoiceInterview() {
  const { user } = useAuth()
  const notify = useNotify()
  const [phase, setPhase] = useState('setup') // setup | interview | review

  // Setup state
  const [personaId, setPersonaId] = useState(null)
  const [role, setRole] = useState(user?.targetRole || 'Full Stack Engineer')
  const [difficulty, setDifficulty] = useState('medium')
  const [interviewType, setInterviewType] = useState('mixed')

  // Interview state
  const [session, setSession] = useState(null)
  const [conversation, setConversation] = useState([]) // [{role: 'ai'|'user', content}]
  const [transcript, setTranscript] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [turnIndex, setTurnIndex] = useState(0)
  const [sessionEnding, setSessionEnding] = useState(false)

  // Review state
  const [feedback, setFeedback] = useState(null)
  const [loadingFeedback, setLoadingFeedback] = useState(false)

  const recognitionRef = useRef(null)
  const synthRef = useRef(window.speechSynthesis)
  const bottomRef = useRef(null)
  const convRef = useRef([])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [conversation])

  // ── TTS ──────────────────────────────────────────────────────────────────
  const speak = useCallback((text) => {
    return new Promise(resolve => {
      if (!synthRef.current || !text) { resolve(); return }
      synthRef.current.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      const voices = synthRef.current.getVoices()
      // Pick best available voice
      const preferred = voices.find(v => v.name.includes('Google UK English Female'))
        || voices.find(v => v.name.includes('Google') && v.lang.startsWith('en'))
        || voices.find(v => v.lang === 'en-US' && !v.localService)
        || voices[0]
      if (preferred) utter.voice = preferred
      utter.rate = 0.92; utter.pitch = 1.05; utter.volume = 1
      setIsSpeaking(true)
      utter.onend = () => { setIsSpeaking(false); resolve() }
      utter.onerror = () => { setIsSpeaking(false); resolve() }
      synthRef.current.speak(utter)
    })
  }, [])

  // ── STT ──────────────────────────────────────────────────────────────────
  const startRecording = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { notify('Speech recognition not supported. Use text input below.', 'error'); return }
    const rec = new SR()
    rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US'
    rec.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join(' ')
      setTranscript(t)
    }
    rec.onerror = (e) => { if (e.error !== 'no-speech') { setIsRecording(false); notify('Mic error: ' + e.error, 'error') } }
    rec.start()
    recognitionRef.current = rec
    setIsRecording(true)
  }, [notify])

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setIsRecording(false)
  }, [])

  // ── AI Turn ───────────────────────────────────────────────────────────────
  const aiTurn = useCallback(async (userSaid, idx, sessionId, existingConv) => {
    setIsThinking(true)
    try {
      // Build history for context
      const history = existingConv.map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content }))

      const result = await interviewAPI.voiceTurn({
        sessionId,
        userTranscript: userSaid || '',
        turnIndex: idx,
        conversationHistory: history
      })

      const aiText = result.response
      const newConv = [...existingConv]
      if (userSaid) newConv.push({ role: 'user', content: userSaid })
      newConv.push({ role: 'ai', content: aiText })
      convRef.current = newConv
      setConversation([...newConv])
      setTurnIndex(idx + 1)

      if (result.shouldEnd) {
        setSessionEnding(true)
      }

      setIsThinking(false)
      await speak(aiText)

    } catch (err) {
      setIsThinking(false)
      notify('AI error: ' + (err.error || err.message || 'unknown'), 'error')
    }
  }, [speak, notify])

  // ── Start Interview ───────────────────────────────────────────────────────
  const startInterview = async () => {
    if (!personaId) { notify('Please select an interviewer persona', 'error'); return }
    setIsThinking(true)
    try {
      const sess = await interviewAPI.start({ targetRole: role, difficulty, interviewType, personaId })
      setSession(sess)
      setConversation([])
      convRef.current = []
      setPhase('interview')
      // Trigger intro turn
      await aiTurn('', 0, sess.id, [])
    } catch (err) {
      notify('Failed to start: ' + (err.error || err.message || 'Check server'), 'error')
      setIsThinking(false)
    }
  }

  // ── Submit Answer ─────────────────────────────────────────────────────────
  const submitAnswer = async () => {
    if (!transcript.trim()) { notify('Please speak or type your answer', 'error'); return }
    stopRecording()
    const answer = transcript
    setTranscript('')
    await aiTurn(answer, turnIndex, session.id, convRef.current)
  }

  // ── End & Get Feedback ────────────────────────────────────────────────────
  const finishInterview = async () => {
    setLoadingFeedback(true)
    try {
      const result = await interviewAPI.complete(session.id)
      setFeedback(result.feedback)
      setPhase('review')
    } catch (err) {
      notify('Error completing session', 'error')
    }
    setLoadingFeedback(false)
  }

  const persona = PERSONAS.find(p => p.id === personaId)

  // ══════════════════════════════════════════════════════════════════════════
  // REVIEW PHASE
  // ══════════════════════════════════════════════════════════════════════════
  if (phase === 'review') {
    const fb = feedback || {}
    return (
      <div>
        <div className="ph">
          <div><div className="ph-title">Interview Complete 🎉</div><div className="ph-sub">{role} · {persona?.name}</div></div>
          <button className="btn btn-s" onClick={() => { setPhase('setup'); setSession(null); setConversation([]); convRef.current = []; setFeedback(null); setTurnIndex(0); setSessionEnding(false) }}>
            🔄 New Interview
          </button>
        </div>
        <div className="pc">
          {loadingFeedback ? (
            <div style={{ textAlign: 'center', padding: '60px 0' }}><Dots /><div style={{ marginTop: 12, color: 'var(--text2)', fontSize: 14 }}>Generating your performance analysis...</div></div>
          ) : (
            <>
              {/* Verdict */}
              <div className="card mb4" style={{ background: 'linear-gradient(135deg, rgba(79,142,247,.07), rgba(124,94,247,.05))', borderColor: 'rgba(79,142,247,.2)', textAlign: 'center', padding: '32px 24px' }}>
                <div style={{ fontSize: 56, marginBottom: 12 }}>
                  {fb.verdict === 'Strong Hire' ? '🌟' : fb.verdict === 'Hire' ? '✅' : fb.verdict === 'Borderline' ? '🤔' : '📚'}
                </div>
                <div className="fdisplay fw7" style={{ fontSize: 28, letterSpacing: -0.5, color: fb.verdict === 'Strong Hire' ? 'var(--green)' : fb.verdict === 'No Hire' ? 'var(--red)' : 'var(--amber)' }}>
                  {fb.verdict || 'Interview Complete'}
                </div>
                {fb.verdictReason && <div style={{ color: 'var(--text2)', fontSize: 14, marginTop: 8, maxWidth: 400, margin: '8px auto 0' }}>{fb.verdictReason}</div>}
              </div>

              <div className="g2 mb4" style={{ gap: 14 }}>
                {fb.executiveSummary && (
                  <div className="card">
                    <div className="card-title mb3">📋 Summary</div>
                    <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text)' }}>{fb.executiveSummary}</div>
                    {fb.interviewReadiness != null && (
                      <div className="mt4">
                        <div className="f jb mb2 ts"><span className="ta-m">Interview Readiness</span><span className="fmono txs">{fb.interviewReadiness}%</span></div>
                        <PBar value={fb.interviewReadiness} color={fb.interviewReadiness >= 70 ? 'teal' : 'orange'} height={6} />
                      </div>
                    )}
                  </div>
                )}
                <div className="card">
                  <div className="card-title mb3">💡 Key Insights</div>
                  {fb.technicalStrengths?.length > 0 && <>
                    <div className="txs ta-m mb2">STRENGTHS</div>
                    {fb.technicalStrengths.map((s, i) => <div key={i} className="list-li"><div className="dot" style={{ background: 'var(--green)' }} /><span className="ts">{s}</span></div>)}
                  </>}
                  <div className="divider" />
                  {fb.biggestGap && <div className="fb warn"><div className="txs ta-m mb1">FOCUS ON</div>{fb.biggestGap}</div>}
                </div>
              </div>

              {fb.areasForImprovement?.length > 0 && (
                <div className="card mb4">
                  <div className="card-title mb3">🛠️ Areas for Improvement</div>
                  <div className="g2" style={{ gap: 12 }}>
                    {fb.areasForImprovement.map((a, i) => (
                      <div key={i} className="fb warn">
                        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{a.area}</div>
                        <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 6 }}>{a.detail}</div>
                        {a.resources?.map((r, j) => <div key={j} className="txs ta-a">📚 {r}</div>)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {fb.nextSteps?.length > 0 && (
                <div className="card mb4">
                  <div className="card-title mb3">🎯 Next Steps</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {fb.nextSteps.map((s, i) => (
                      <div key={i} className="rs">
                        <div className="rs-num">{i + 1}</div>
                        <div className="ts">{s}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {fb.encouragement && (
                <div style={{ background: 'linear-gradient(135deg, rgba(45,212,191,.07), rgba(79,142,247,.05))', border: '1px solid rgba(45,212,191,.18)', borderRadius: 12, padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 22 }}>✨</span>
                  <div style={{ fontSize: 14, lineHeight: 1.7 }}>{fb.encouragement}</div>
                </div>
              )}

              {/* Conversation transcript */}
              <div className="card mt4">
                <div className="card-title mb3">📝 Interview Transcript</div>
                <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                  {conversation.map((m, i) => (
                    <div key={i} className={`chat-msg ${m.role === 'user' ? 'user' : 'ai'}`}>
                      <div className={`cav ${m.role === 'user' ? 'user' : 'ai'}`}>{m.role === 'user' ? '👤' : persona?.emoji || '🤖'}</div>
                      <div className="bubble">{m.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // INTERVIEW PHASE
  // ══════════════════════════════════════════════════════════════════════════
  if (phase === 'interview') {
    return (
      <div>
        <div className="ph">
          <div>
            <div className="ph-title">Live AI Interview</div>
            <div className="ph-sub">{persona?.name} · {role} · Turn {turnIndex}</div>
          </div>
          <div className="f g2x ic">
            {(isSpeaking || isThinking) && (
              <div className="vstatus">
                <div className="vdot" style={{ background: isThinking ? 'var(--amber)' : 'var(--accent3)' }} />
                {isThinking ? 'Thinking...' : 'AI Speaking...'}
              </div>
            )}
            <span className="badge b-blue">{difficulty}</span>
            {sessionEnding && (
              <button className="btn btn-p btn-sm" onClick={finishInterview} disabled={loadingFeedback}>
                {loadingFeedback ? <><Spinner /> Generating...</> : '✅ Get Feedback'}
              </button>
            )}
          </div>
        </div>
        <div className="pc">
          <div className="g2" style={{ gap: 16, alignItems: 'start' }}>

            {/* Left: Interviewer + Answer */}
            <div>
              <div className="card mb3" style={{ textAlign: 'center', padding: '28px 20px' }}>
                <div className={`ai-av ${isSpeaking ? 'speaking' : 'idle'}`} style={{ margin: '0 auto 14px' }}>{persona?.emoji}</div>
                <div style={{ fontFamily: 'var(--display)', fontSize: 18, fontWeight: 700 }}>{persona?.name}</div>
                <div style={{ fontSize: 12.5, color: 'var(--text2)', marginBottom: 4 }}>{persona?.title} · {persona?.company}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>{persona?.style}</div>
                {isSpeaking && (
                  <div className="wave" style={{ justifyContent: 'center', margin: '14px auto 0', width: 'fit-content' }}>
                    {[...Array(14)].map((_, i) => (
                      <div key={i} className="wave-bar" style={{ animationDelay: `${i * 0.07}s` }} />
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-title mb3">🎤 Your Answer</div>
                {isRecording && (
                  <div className="mb3">
                    <div className="vstatus mb2"><div className="vdot" style={{ background: 'var(--red)' }} />Recording — speak clearly</div>
                    <div className="wave" style={{ justifyContent: 'center' }}>
                      {[...Array(18)].map((_, i) => <div key={i} className="wave-bar" style={{ background: 'var(--red)', animationDelay: `${i * 0.055}s` }} />)}
                    </div>
                  </div>
                )}
                <textarea className="ta" value={transcript} onChange={e => setTranscript(e.target.value)}
                  placeholder="Click 🎤 to speak, or type your answer here..." style={{ minHeight: 90 }} />
                <div className="f g2x mt3">
                  <button
                    className={`rec-btn ${isRecording ? 'recording' : ''}`}
                    style={{ width: 44, height: 44, fontSize: 18, flexShrink: 0 }}
                    onClick={() => isRecording ? stopRecording() : startRecording()}
                    title={isRecording ? 'Stop recording' : 'Start recording'}>
                    {isRecording ? '⏹' : '🎤'}
                  </button>
                  <button className="btn btn-p w100" disabled={!transcript.trim() || isThinking || isSpeaking}
                    onClick={submitAnswer}>
                    {isThinking ? <><Spinner /> Processing...</> : 'Submit Answer →'}
                  </button>
                </div>
                <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text3)' }}>
                  💡 Tip: Click mic to record voice, or type directly. Press Submit when ready.
                </div>
              </div>
            </div>

            {/* Right: Conversation */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', maxHeight: 'calc(100vh - 180px)' }}>
              <div className="card-title mb3">💬 Live Conversation</div>
              <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
                {conversation.length === 0 && isThinking && (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text2)' }}>
                    <Dots />
                    <div style={{ marginTop: 10, fontSize: 13 }}>{persona?.name} is preparing your interview...</div>
                  </div>
                )}
                {conversation.map((m, i) => (
                  <div key={i} className={`chat-msg ${m.role === 'user' ? 'user' : 'ai'}`}>
                    <div className={`cav ${m.role === 'user' ? 'user' : 'ai'}`}>
                      {m.role === 'user' ? '👤' : persona?.emoji}
                    </div>
                    <div className="bubble">{m.content}</div>
                  </div>
                ))}
                {isThinking && conversation.length > 0 && (
                  <div className="chat-msg ai">
                    <div className="cav ai">{persona?.emoji}</div>
                    <div className="bubble"><Dots /></div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
              {sessionEnding && (
                <div style={{ marginTop: 12, padding: '12px 14px', background: 'rgba(34,197,94,.08)', border: '1px solid rgba(34,197,94,.2)', borderRadius: 8, fontSize: 13 }}>
                  ✅ Interview concluded. Click <strong>"Get Feedback"</strong> above for your full analysis.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SETUP PHASE
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div>
      <div className="ph">
        <div><div className="ph-title">🎤 Voice AI Interview</div><div className="ph-sub">Real-time AI interviewer with speech recognition & synthesis</div></div>
      </div>
      <div className="pc">
        <div className="g2" style={{ gap: 14 }}>
          <div>
            <div className="card mb3">
              <div className="card-title mb1">Choose Your Interviewer</div>
              <div className="card-sub">Each persona has a unique style and focus area</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {PERSONAS.map(p => (
                  <div key={p.id} className={`persona-card ${personaId === p.id ? 'sel' : ''}`} onClick={() => setPersonaId(p.id)}>
                    <span style={{ fontSize: 26 }}>{p.emoji}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--accent)', fontFamily: 'var(--mono)', margin: '2px 0' }}>{p.title} · {p.company}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)' }}>{p.style}</div>
                    </div>
                    {personaId === p.id && <span style={{ color: 'var(--accent)', fontSize: 16 }}>✓</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="card mb3">
              <div className="card-title mb3">⚙️ Configuration</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="ig">
                  <div className="lbl">Target Role</div>
                  <select className="sel" value={role} onChange={e => setRole(e.target.value)}>
                    {ROLES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div className="ig">
                  <div className="lbl">Interview Type</div>
                  <select className="sel" value={interviewType} onChange={e => setInterviewType(e.target.value)}>
                    <option value="mixed">Mixed (Technical + Behavioral)</option>
                    <option value="technical">Technical Deep-Dive</option>
                    <option value="behavioral">Behavioral Only</option>
                    <option value="system_design">System Design</option>
                  </select>
                </div>
                <div className="ig">
                  <div className="lbl">Difficulty</div>
                  <div className="tabs">
                    {['easy','medium','hard'].map(d => (
                      <button key={d} className={`tab ${difficulty === d ? 'active' : ''}`} onClick={() => setDifficulty(d)}>
                        {d === 'easy' ? '🟢' : d === 'medium' ? '🟡' : '🔴'} {d[0].toUpperCase() + d.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="card mb3">
              <div className="card-title mb3">💡 How It Works</div>
              <div className="tl">
                {['AI interviewer introduces themselves & starts questioning','You respond by speaking (microphone) or typing','AI listens, acknowledges, asks follow-ups naturally','After 6-8 turns, interview concludes automatically','Receive full AI-powered performance analysis & roadmap'].map((s, i) => (
                  <div key={i} className="tl-item"><div className="tl-dot done" /><div className="ts">{s}</div></div>
                ))}
              </div>
            </div>

            <div style={{ background: 'rgba(245,158,11,.07)', border: '1px solid rgba(245,158,11,.2)', borderRadius: 9, padding: '12px 14px', fontSize: 12.5, color: 'var(--text2)', marginBottom: 14 }}>
              ⚠️ <strong>Browser requirement:</strong> Allow microphone access when prompted. Works best in Chrome/Edge. Firefox may need settings adjustment.
            </div>

            <button className="btn btn-p btn-lg w100" onClick={startInterview} disabled={!personaId || isThinking}>
              {isThinking ? <><Spinner /> Starting interview...</> : '🚀 Start Live Interview'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function PBar({ value, color }) {
  return <div className="pbar" style={{ height: 6 }}><div className={`pbar-fill pf-${color}`} style={{ width: `${value}%` }} /></div>
}
