import { useEffect, useState } from 'react'
import { useApp } from '../../context/AppContext'
import StarsCanvas from './StarsCanvas'

function Sleigh() {
  return (
    <svg viewBox="0 0 230 70" className="h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id="trail" x1="0" x2="1">
          <stop offset="0" stopColor="#ffd166" stopOpacity="0" />
          <stop offset="1" stopColor="#ffd166" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {/* magic trail */}
      <path d="M-120 52 Q -40 60 22 46" stroke="url(#trail)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g fill="#0a0f26" stroke="#ffd166" strokeOpacity="0.45" strokeWidth="0.9">
        {/* sleigh */}
        <path d="M22 40 h46 q9 0 11 -12 h5 q-2 24 -22 24 h-36 q-9 0 -9 -7 z" />
        <path d="M18 56 q4 4 12 4 h44 q8 0 10 -6" fill="none" strokeWidth="1.6" />
        {/* santa */}
        <circle cx="50" cy="24" r="5" />
        <path d="M42 40 q2 -14 8 -14 q7 0 9 14 z" />
        <path d="M46 20 l4 -8 l6 7 z" fill="#ff4d6d" stroke="none" />
        {/* gift sack */}
        <circle cx="34" cy="32" r="8" />
        {/* reins */}
        <path d="M78 30 L120 36 L170 30" fill="none" strokeWidth="0.8" />
        {/* reindeer 1 */}
        <ellipse cx="132" cy="38" rx="14" ry="6" />
        <path d="M144 34 l6 -9 l4 2 l-5 9 z" />
        <path d="M152 24 l-2 -8 M152 24 l5 -6 M150 18 l-4 -3" fill="none" strokeWidth="1.2" />
        <path d="M122 42 l-6 8 M128 43 l-2 9 M138 43 l3 9 M142 42 l7 7" fill="none" strokeWidth="1.4" />
        {/* reindeer 2 */}
        <ellipse cx="184" cy="32" rx="14" ry="6" />
        <path d="M196 28 l6 -9 l4 2 l-5 9 z" />
        <path d="M204 18 l-2 -8 M204 18 l5 -6 M202 12 l-4 -3" fill="none" strokeWidth="1.2" />
        <path d="M174 36 l-6 8 M180 37 l-2 9 M190 37 l3 9 M194 36 l7 7" fill="none" strokeWidth="1.4" />
        <circle cx="207" cy="22" r="1.8" fill="#ff4d6d" stroke="none" />
      </g>
    </svg>
  )
}

function Moon() {
  const { reduceMotion } = useApp()
  const [flight, setFlight] = useState(0)

  useEffect(() => {
    if (reduceMotion) return
    let t: number
    const schedule = (first = false) => {
      t = window.setTimeout(
        () => {
          setFlight((f) => f + 1)
          schedule()
        },
        first ? 9000 : 28000 + Math.random() * 22000,
      )
    }
    schedule(true)
    return () => window.clearTimeout(t)
  }, [reduceMotion])

  return (
    <div
      className="absolute right-[7%] top-[calc(var(--safe-top)+5.5rem)] h-16 w-16 sm:right-[10%] sm:top-24 sm:h-24 sm:w-24 lg:h-28 lg:w-28"
      aria-hidden="true"
    >
      <div
        className="absolute -inset-10 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,240,200,0.28), rgba(255,209,102,0.08) 45%, transparent 70%)' }}
      />
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 35% 35%, #fffaf0 0%, #fdf1d4 40%, #e8d6aa 75%, #cdb987 100%)',
          boxShadow: '0 0 40px 6px rgba(255, 236, 190, 0.35), inset -8px -6px 18px rgba(150, 120, 60, 0.35)',
        }}
      >
        <span className="absolute left-[22%] top-[30%] h-[18%] w-[18%] rounded-full bg-[#d9c595]/60" />
        <span className="absolute left-[55%] top-[52%] h-[24%] w-[24%] rounded-full bg-[#d9c595]/50" />
        <span className="absolute left-[38%] top-[66%] h-[10%] w-[10%] rounded-full bg-[#d9c595]/60" />
      </div>
      {flight > 0 && (
        <div
          key={flight}
          className="absolute left-1/2 top-1/2 -ml-[70px] -mt-[22px] w-[140px] sm:-ml-[95px] sm:w-[190px]"
          style={{ animation: 'sleigh-fly 9s cubic-bezier(.35,.1,.4,1) forwards' }}
        >
          <Sleigh />
        </div>
      )}
    </div>
  )
}

/** Fixed night sky: gradient + slow aurora + twinkling stars + moon & sleigh. */
export default function Sky() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 80% at 50% 0%, #0d1240 0%, #070b24 45%, #050816 75%), #050816',
        }}
      />
      {/* aurora */}
      <div className="absolute inset-0">
        <div
          className="aurora-blob left-[-20%] top-[-15%] h-[55vmax] w-[70vmax]"
          style={{ background: 'radial-gradient(closest-side, #7c3aed, transparent)', animation: 'aurora-a 48s ease-in-out infinite', opacity: 0.44 }}
        />
        <div
          className="aurora-blob right-[-25%] top-[5%] h-[50vmax] w-[60vmax]"
          style={{ background: 'radial-gradient(closest-side, #06b6d4, transparent)', animation: 'aurora-b 60s ease-in-out infinite', opacity: 0.34 }}
        />
        <div
          className="aurora-blob bottom-[-20%] left-[10%] h-[45vmax] w-[65vmax]"
          style={{ background: 'radial-gradient(closest-side, #ec4899, transparent)', animation: 'aurora-c 54s ease-in-out infinite', opacity: 0.3 }}
        />
      </div>
      <StarsCanvas />
      <Moon />
      {/* soft vignette */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(2,4,12,0.65))' }} />
    </div>
  )
}
