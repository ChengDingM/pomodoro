import { useState, useEffect, useRef } from 'react'
import './App.css'

const MODES = {
  work:  { label: 'FOCUS',  duration: 25 * 60, color: '#e94560' },
  break: { label: 'BREAK',  duration:  5 * 60, color: '#0f9b8e' }
}

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function fmt(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function playDone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc  = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.value = freq
      const t = ctx.currentTime + i * 0.32
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.22, t + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55)
      osc.start(t)
      osc.stop(t + 0.55)
    })
  } catch (_) {}
}

export default function App() {
  const [mode, setMode]         = useState('work')
  const [timeLeft, setTimeLeft] = useState(MODES.work.duration)
  const [running, setRunning]   = useState(false)
  const [sessions, setSessions] = useState(0)

  const cfg      = MODES[mode]
  const progress = (cfg.duration - timeLeft) / cfg.duration
  const offset   = CIRCUMFERENCE * (1 - progress)

  // Countdown tick
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setTimeLeft(t => Math.max(0, t - 1)), 1000)
    return () => clearInterval(id)
  }, [running])

  // Completion handler
  useEffect(() => {
    if (timeLeft !== 0 || !running) return
    setRunning(false)
    playDone()
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(
        mode === 'work' ? '🍅 Time for a break!' : '💪 Back to focus!',
        { body: mode === 'work' ? 'Nice work — take 5 minutes.' : "Break's over, let's go!" }
      )
    }
    if (mode === 'work') {
      setSessions(s => s + 1)
      setMode('break')
      setTimeLeft(MODES.break.duration)
    } else {
      setMode('work')
      setTimeLeft(MODES.work.duration)
    }
  }, [timeLeft, running, mode])

  // Ask for notification permission once
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default')
      Notification.requestPermission()
  }, [])

  function switchMode(m) {
    setRunning(false)
    setMode(m)
    setTimeLeft(MODES[m].duration)
  }

  function reset() {
    setRunning(false)
    setTimeLeft(cfg.duration)
  }

  const dots = Array.from({ length: Math.max(sessions, 4) })

  return (
    <div className="app" style={{ '--accent': cfg.color }}>

      {/* drag region for the hidden title bar */}
      <div className="drag-zone" />

      <div className="tabs">
        <button className={`tab${mode === 'work'  ? ' active' : ''}`} onClick={() => switchMode('work')}>Focus</button>
        <button className={`tab${mode === 'break' ? ' active' : ''}`} onClick={() => switchMode('break')}>Break</button>
      </div>

      <div className="ring-wrap">
        <svg className="ring-svg" viewBox="0 0 200 200">
          <circle className="ring-bg" cx="100" cy="100" r={RADIUS} />
          <circle
            className="ring-fg"
            cx="100" cy="100" r={RADIUS}
            style={{ strokeDasharray: CIRCUMFERENCE, strokeDashoffset: offset, stroke: cfg.color }}
          />
        </svg>
        <div className="ring-inner">
          <span className="time">{fmt(timeLeft)}</span>
          <span className="sublabel">{cfg.label}</span>
        </div>
      </div>

      <div className="controls">
        <button className="btn-reset" onClick={reset} title="Reset">↺</button>
        <button className="btn-start" onClick={() => setRunning(r => !r)}>
          {running ? 'PAUSE' : 'START'}
        </button>
      </div>

      <div className="sessions">
        <p className="sessions-title">Sessions</p>
        <div className="dots">
          {dots.map((_, i) => (
            <span key={i} className={`dot${i < sessions ? ' done' : ''}`} />
          ))}
        </div>
      </div>

    </div>
  )
}
