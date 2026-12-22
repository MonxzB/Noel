import { useEffect, useMemo, useRef } from 'react'
import { useApp } from '../../context/AppContext'

// Detect optional public/assets/bg-village.webp at build/dev time with zero 404s if absent
const VILLAGE_MATCH = import.meta.glob('/public/assets/bg-village.webp')
const HAS_VILLAGE_IMAGE = Object.keys(VILLAGE_MATCH).length > 0

export interface BackgroundProps {
  /** 'sky' = --sky-gradient (Gate, Scene 1, Scene 2), 'dark' = --sky-dark-gradient (Scene 3) */
  variant?: 'sky' | 'dark'
  /** Render bottom snow hills & warm-windowed village (or bg-village.webp if present) */
  showVillage?: boolean
  /** Render 2-layer falling snow Canvas (disable on Scene 3 which has its own 6-point snow) */
  showSnow?: boolean
  /** Optional soft ice-blue radial glow behind Scene 1 tree (#cfe6ff ~35%) */
  showTreeHalo?: boolean
  /** Optional cool ice-blue + pale warm bokeh for Scene 2 */
  showBokeh?: boolean
  /** Fixed viewport background (recommended for scrollable scenes like Scene 2) */
  fixed?: boolean
}

const FOUR_POINT_STARS = [
  { x: '16%', y: '10%', size: 14, dur: 3.4, delay: 0.2 },
  { x: '28%', y: '7%', size: 10, dur: 4.1, delay: 1.1 },
  { x: '42%', y: '13%', size: 12, dur: 3.8, delay: 0.6 },
  { x: '56%', y: '8%', size: 16, dur: 4.5, delay: 1.8 },
  { x: '68%', y: '15%', size: 11, dur: 3.2, delay: 0.4 },
  { x: '78%', y: '9%', size: 13, dur: 4.2, delay: 1.5 },
  { x: '87%', y: '18%', size: 10, dur: 3.6, delay: 2.1 },
  { x: '22%', y: '24%', size: 9, dur: 4.4, delay: 0.9 },
  { x: '63%', y: '26%', size: 10, dur: 3.9, delay: 1.3 },
  { x: '34%', y: '21%', size: 8, dur: 3.5, delay: 2.4 },
  { x: '81%', y: '29%', size: 9, dur: 4.0, delay: 0.7 },
]

const SNOW_GLINTS = [
  { x: '12%', y: '91%', size: 6, delay: 0.2 },
  { x: '27%', y: '94%', size: 5, delay: 1.1 },
  { x: '41%', y: '89%', size: 7, delay: 0.6 },
  { x: '58%', y: '93%', size: 6, delay: 1.7 },
  { x: '73%', y: '90%', size: 5, delay: 0.9 },
  { x: '86%', y: '94%', size: 7, delay: 1.4 },
]

/** Lightweight 2-layer falling snow canvas (far + near, DPR <= 2, pauses when tab hidden). */
export function TwoLayerSnowCanvas({
  reduceMotion,
  className = '',
}: {
  reduceMotion: boolean
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rmRef = useRef(reduceMotion)
  rmRef.current = reduceMotion

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let raf = 0
    let last = 0
    let running = false

    interface Flake {
      x: number
      y: number
      r: number
      vy: number
      vx: number
      phase: number
      alpha: number
      layer: 0 | 1
    }

    let flakes: Flake[] = []
    const makeFlake = (layer: 0 | 1, fromTop = false): Flake => ({
      x: Math.random() * w,
      y: fromTop ? -12 - Math.random() * 24 : Math.random() * h,
      r: layer === 0 ? 1.1 + Math.random() * 1.4 : 2.1 + Math.random() * 2.2,
      vy: layer === 0 ? 18 + Math.random() * 20 : 36 + Math.random() * 34,
      vx: (Math.random() - 0.5) * (layer === 0 ? 10 : 18),
      phase: Math.random() * Math.PI * 2,
      alpha: layer === 0 ? 0.35 + Math.random() * 0.3 : 0.6 + Math.random() * 0.35,
      layer,
    })

    const rebuild = () => {
      const mobile = window.innerWidth < 640
      const farCount = rmRef.current ? 10 : mobile ? 18 : 28
      const nearCount = rmRef.current ? 8 : mobile ? 14 : 22
      flakes = [
        ...Array.from({ length: farCount }, () => makeFlake(0)),
        ...Array.from({ length: nearCount }, () => makeFlake(1)),
      ]
    }

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      const time = t / 1000
      const speedMul = rmRef.current ? 0.2 : 1

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#eef3f6'
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.vy * dt * speedMul
        f.x += (f.vx + Math.sin(time * (f.layer ? 0.95 : 0.6) + f.phase) * (f.layer ? 12 : 6)) * dt * speedMul
        if (f.y > h + 14) {
          flakes[i] = makeFlake(f.layer, true)
          continue
        }
        if (f.x < -12) f.x = w + 10
        if (f.x > w + 12) f.x = -10
        ctx.globalAlpha = f.alpha
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const loop = (t: number) => {
      draw(t)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || document.hidden) return
      running = true
      last = 0
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    resize()
    rebuild()
    start()
    const onResize = () => {
      resize()
      rebuild()
    }
    const onVis = () => (document.hidden ? stop() : start())
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden="true"
    />
  )
}

/** Layered SVG snowy hills & cozy winter village cottages with --window-glow windows. */
function SnowVillageSVG({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[23%] min-h-[128px] max-h-[220px] w-full overflow-hidden">
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <filter id="winGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--snow-shadow)" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--snow)" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--snow)" />
            <stop offset="100%" stopColor="var(--snow-shadow)" />
          </linearGradient>
        </defs>

        {/* Distant rolling snow hill */}
        <path
          d="M0 150 Q240 88 520 132 T1060 118 T1440 140 V260 H0 Z"
          fill="url(#hillFar)"
        />

        {/* Tiny distant pines */}
        <g fill="var(--pine)" opacity="0.58">
          <path d="M126 128 L138 92 L150 128 Z" />
          <path d="M150 132 L160 102 L170 132 Z" />
          <path d="M432 130 L444 95 L456 130 Z" />
          <path d="M982 126 L995 88 L1008 126 Z" />
          <path d="M1012 128 L1022 98 L1032 128 Z" />
          <path d="M1288 134 L1302 94 L1316 134 Z" />
        </g>

        {/* Cozy cottage group — left */}
        <g transform="translate(185, 96)">
          <rect x="8" y="24" width="44" height="32" rx="2" fill="var(--sky-dark-top)" opacity="0.88" />
          <path d="M2 26 L30 4 L58 26 Z" fill="var(--navy)" opacity="0.88" />
          <path d="M0 26 Q30 2 60 26" fill="none" stroke="var(--snow)" strokeWidth="4" strokeLinecap="round" />
          <rect x="16" y="32" width="10" height="11" rx="1.5" fill="var(--window-glow)" filter="url(#winGlow)" />
          <rect x="34" y="32" width="10" height="11" rx="1.5" fill="var(--window-glow)" filter="url(#winGlow)" />
        </g>
        <g transform="translate(256, 110) scale(0.78)">
          <rect x="8" y="24" width="42" height="30" rx="2" fill="var(--sky-top)" opacity="0.88" />
          <path d="M2 26 L29 6 L56 26 Z" fill="var(--navy)" opacity="0.82" />
          <path d="M0 26 Q29 4 58 26" fill="none" stroke="var(--snow)" strokeWidth="4" strokeLinecap="round" />
          <rect x="22" y="33" width="12" height="12" rx="1.5" fill="var(--window-glow)" filter="url(#winGlow)" />
        </g>

        {/* Cozy cottage group — right */}
        <g transform="translate(1130, 94)">
          <rect x="8" y="24" width="48" height="34" rx="2" fill="var(--sky-dark-top)" opacity="0.88" />
          <path d="M2 26 L32 3 L62 26 Z" fill="var(--navy)" opacity="0.88" />
          <path d="M0 26 Q32 1 64 26" fill="none" stroke="var(--snow)" strokeWidth="4" strokeLinecap="round" />
          <rect x="16" y="34" width="11" height="12" rx="1.5" fill="var(--window-glow)" filter="url(#winGlow)" />
          <rect x="37" y="34" width="11" height="12" rx="1.5" fill="var(--window-glow)" filter="url(#winGlow)" />
        </g>
        <g transform="translate(1206, 108) scale(0.8)">
          <rect x="8" y="24" width="40" height="30" rx="2" fill="var(--sky-top)" opacity="0.85" />
          <path d="M2 26 L28 6 L54 26 Z" fill="var(--navy)" opacity="0.82" />
          <path d="M0 26 Q28 4 56 26" fill="none" stroke="var(--snow)" strokeWidth="4" strokeLinecap="round" />
          <rect x="20" y="33" width="11" height="11" rx="1.5" fill="var(--window-glow)" filter="url(#winGlow)" />
        </g>

        {/* Mid snow drift */}
        <path
          d="M0 176 Q320 128 680 168 T1440 162 V260 H0 Z"
          fill="url(#hillMid)"
        />
        {/* Soft foreground snow slope */}
        <path
          d="M0 212 Q420 176 860 206 T1440 192 V260 H0 Z"
          fill="var(--snow)"
        />
        {/* Subtle ridge shadow */}
        <path
          d="M0 212 Q420 176 860 206 T1440 192"
          fill="none"
          stroke="var(--snow-shadow)"
          strokeWidth="2.5"
          opacity="0.7"
        />
      </svg>

      {/* Tiny snow sparkles glinting across the snow ground */}
      {SNOW_GLINTS.map((g, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: g.x,
            top: g.y,
            width: g.size,
            height: g.size,
            background: 'var(--text)',
            boxShadow: '0 0 8px var(--text)',
            animation: reduceMotion
              ? undefined
              : `snow-glint ${(2.6 + (i % 3) * 0.7).toFixed(1)}s ease-in-out ${g.delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}

/**
 * Shared Winter Night Blue Background used across all scenes:
 * - Sky gradient (--sky-gradient or darker --sky-dark-gradient)
 * - Soft floating moon at top-left
 * - 3 translucent drifting clouds
 * - Twinkling 4-pointed stars
 * - Optional 2-layer falling snow, Scene 1 ice-blue tree halo, Scene 2 cool/warm bokeh
 * - Bottom snow hills + cozy warm-windowed village (or public/assets/bg-village.webp if provided)
 */
export default function Background({
  variant = 'sky',
  showVillage = true,
  showSnow = true,
  showTreeHalo = false,
  showBokeh = false,
  fixed = false,
}: BackgroundProps) {
  const { reduceMotion } = useApp()

  const bokehItems = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 33) % 88)}%`,
        top: `${8 + ((i * 27) % 72)}%`,
        size: 20 + (i % 4) * 18,
        warm: i % 3 === 0,
        dur: 10 + (i % 5) * 2.5,
        delay: (i % 5) * -1.6,
      })),
    []
  )

  return (
    <div
      className={`pointer-events-none inset-0 z-0 overflow-hidden ${fixed ? 'fixed' : 'absolute'}`}
      style={{
        background: variant === 'dark' ? 'var(--sky-dark-gradient)' : 'var(--sky-gradient)',
      }}
      aria-hidden="true"
    >
      {/* Floating Moon at top-left */}
      <div
        className="absolute left-[7%] top-[6%] h-16 w-16 sm:left-[9%] sm:top-[7%] sm:h-24 sm:w-24"
        style={{
          animation: reduceMotion ? undefined : 'moon-float 8.5s ease-in-out infinite',
        }}
      >
        <div
          className="absolute -inset-6 rounded-full blur-2xl sm:-inset-8"
          style={{ background: 'var(--moon-glow)' }}
        />
        <div
          className="relative h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #ffffff 0%, var(--moon) 62%, var(--snow-shadow) 100%)',
            boxShadow: '0 0 36px var(--moon-glow)',
          }}
        />
      </div>

      {/* 3 Soft Translucent Drifting Clouds with Parallax */}
      <div
        className="absolute left-[4%] top-[14%] h-14 w-52 rounded-full blur-2xl sm:h-20 sm:w-80"
        style={{
          background: 'rgba(233, 241, 247, 0.16)',
          animation: reduceMotion ? undefined : 'cloud-drift-a 38s ease-in-out infinite',
        }}
      />
      <div
        className="absolute right-[6%] top-[24%] h-16 w-60 rounded-full blur-2xl sm:h-24 sm:w-96"
        style={{
          background: 'rgba(233, 241, 247, 0.14)',
          animation: reduceMotion ? undefined : 'cloud-drift-b 46s ease-in-out infinite',
        }}
      />
      <div
        className="absolute left-[32%] top-[38%] h-12 w-56 rounded-full blur-3xl sm:h-16 sm:w-80"
        style={{
          background: 'rgba(207, 230, 255, 0.13)',
          animation: reduceMotion ? undefined : 'cloud-drift-a 54s ease-in-out infinite',
        }}
      />

      {/* Twinkling 4-Pointed Stars */}
      {FOUR_POINT_STARS.map((s, i) => (
        <svg
          key={`star-${i}`}
          viewBox="0 0 24 24"
          className="absolute"
          style={{
            left: s.x,
            top: s.y,
            width: s.size,
            height: s.size,
            animation: reduceMotion
              ? undefined
              : `star-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
          }}
          fill="var(--moon)"
        >
          <path d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6 Z" />
        </svg>
      ))}

      {/* Optional Scene 1 Soft Radial Ice-Blue Tree Halo (#cfe6ff ~35%) */}
      {showTreeHalo && (
        <div
          className="absolute left-1/2 top-[46%] h-[78dvh] w-[min(92vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--tree-halo) 0%, transparent 68%)',
          }}
        />
      )}

      {/* Optional Scene 2 Cool Ice-Blue + Pale Warm Bokeh */}
      {showBokeh &&
        bokehItems.map((b) => (
          <span
            key={`wb-${b.id}`}
            className="absolute rounded-full blur-xl"
            style={{
              left: b.left,
              top: b.top,
              width: b.size,
              height: b.size,
              background: b.warm
                ? 'radial-gradient(circle, var(--bokeh-warm), transparent 70%)'
                : 'radial-gradient(circle, var(--bokeh-cool), transparent 70%)',
              animation: reduceMotion
                ? undefined
                : `moon-float ${b.dur}s ease-in-out ${b.delay}s infinite`,
            }}
          />
        ))}

      {/* Bottom Snow Hills + Village (auto-uses public/assets/bg-village.webp when present) */}
      {showVillage &&
        (HAS_VILLAGE_IMAGE ? (
          <img
            src="/assets/bg-village.webp"
            alt=""
            className="absolute inset-x-0 bottom-0 max-h-[38%] w-full object-cover object-bottom"
          />
        ) : (
          <SnowVillageSVG reduceMotion={reduceMotion} />
        ))}

      {/* 2-Layer Falling Snow Canvas */}
      {showSnow && <TwoLayerSnowCanvas reduceMotion={reduceMotion} />}
    </div>
  )
}
