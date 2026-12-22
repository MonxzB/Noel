import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { content } from '../content'
import { useApp } from '../context/AppContext'
import {
  createInitialCalcState,
  evaluateScriptFinal,
  formatViDisplay,
  parseCalcKeys,
  resolveCalcScript,
  stepCalc,
  type CalcKey,
  type CalcState,
} from '../lib/calcEngine'
import { emitSparkles } from '../lib/events'
import { pointer, tickPointer } from '../lib/pointer'

export interface CalculatorIntroProps {
  /** Called when the calculator finishes & starts fading out so Gate fades in underneath (~1.5s). */
  onStartExit: () => void
  /** Called once the exit transition (and shatter burst) completes. */
  onComplete: () => void
}

interface KeyDef {
  id: CalcKey
  label: string
  ariaLabel: string
  kind: 'func' | 'digit' | 'op' | 'equals'
  colSpan?: number
}

const KEY_LAYOUT: KeyDef[] = [
  { id: 'AC', label: 'AC', ariaLabel: 'Xóa tất cả', kind: 'func' },
  { id: '±', label: '+/−', ariaLabel: 'Đổi dấu âm dương', kind: 'func' },
  { id: '%', label: '%', ariaLabel: 'Phần trăm', kind: 'func' },
  { id: '÷', label: '÷', ariaLabel: 'Chia', kind: 'op' },

  { id: '7', label: '7', ariaLabel: 'Số 7', kind: 'digit' },
  { id: '8', label: '8', ariaLabel: 'Số 8', kind: 'digit' },
  { id: '9', label: '9', ariaLabel: 'Số 9', kind: 'digit' },
  { id: '×', label: '×', ariaLabel: 'Nhân', kind: 'op' },

  { id: '4', label: '4', ariaLabel: 'Số 4', kind: 'digit' },
  { id: '5', label: '5', ariaLabel: 'Số 5', kind: 'digit' },
  { id: '6', label: '6', ariaLabel: 'Số 6', kind: 'digit' },
  { id: '−', label: '−', ariaLabel: 'Trừ', kind: 'op' },

  { id: '1', label: '1', ariaLabel: 'Số 1', kind: 'digit' },
  { id: '2', label: '2', ariaLabel: 'Số 2', kind: 'digit' },
  { id: '3', label: '3', ariaLabel: 'Số 3', kind: 'digit' },
  { id: '+', label: '+', ariaLabel: 'Cộng', kind: 'op' },

  { id: '0', label: '0', ariaLabel: 'Số 0', kind: 'digit' },
  { id: '.', label: '.', ariaLabel: 'Dấu phẩy thập phân', kind: 'digit' },
  { id: '=', label: '=', ariaLabel: 'Bằng', kind: 'equals', colSpan: 2 },
]

const INTRO_STARS = [
  { x: '18%', y: '11%', size: 12, dur: 3.4, delay: 0.1 },
  { x: '31%', y: '7%', size: 8, dur: 4.2, delay: 1.2 },
  { x: '48%', y: '13%', size: 10, dur: 3.7, delay: 0.6 },
  { x: '66%', y: '9%', size: 14, dur: 4.4, delay: 1.6 },
  { x: '80%', y: '15%', size: 9, dur: 3.3, delay: 0.3 },
  { x: '89%', y: '26%', size: 11, dur: 4.0, delay: 2.0 },
  { x: '12%', y: '28%', size: 9, dur: 3.8, delay: 1.0 },
  { x: '74%', y: '78%', size: 8, dur: 4.3, delay: 0.8 },
  { x: '20%', y: '82%', size: 10, dur: 3.6, delay: 1.5 },
]

const GARLAND_BULB_COUNT = 10

interface ShatterParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  maxLife: number
  phase: number
  gold: boolean
}

/**
 * Glass & Ice Auto-Typing Calculator Intro:
 * - Deep Winter Night Blue sky (#1c2f66 -> #0e1f45), moon, twinkling stars (snow is shared in App.tsx!)
 * - 3D cursor/gyro tilt, snow-icing top cap, pulsing golden fairy garland synced to keypresses
 * - Pure state-machine engine reading content.calc scripts (default / countdown / glitch)
 * - Finale: result glows & scales 1.15x, shatters into particles that rise and morph into falling snow,
 *   while body fades/shrinks and dark sky crossfades smoothly into Gate (~1.5s)
 */
export default function CalculatorIntro({ onStartExit, onComplete }: CalculatorIntroProps) {
  const { reduceMotion, tier } = useApp()

  const scriptSteps = useMemo(() => resolveCalcScript(content.calc), [])
  const [calcState, setCalcState] = useState<CalcState>(() => createInitialCalcState())
  const [caption, setCaption] = useState<string>('')
  const [activeKey, setActiveKey] = useState<CalcKey | null>(null)
  const [rippleTick, setRippleTick] = useState<{ key: CalcKey; id: number } | null>(null)
  const [giftPopTick, setGiftPopTick] = useState(0)
  const [bulbWaveTick, setBulbWaveTick] = useState(0)
  const [glitching, setGlitching] = useState(false)
  const [phase, setPhase] = useState<'typing' | 'glow' | 'exiting'>('typing')
  const [showSkip, setShowSkip] = useState(false)

  const tiltRef = useRef<HTMLDivElement>(null)
  const displayRef = useRef<HTMLDivElement>(null)
  const keyRefs = useRef<Partial<Record<CalcKey, HTMLButtonElement | null>>>({})
  const shatterCanvasRef = useRef<HTMLCanvasElement>(null)
  const shatterRafRef = useRef(0)
  const cancelledRef = useRef(false)
  const finishedRef = useRef(false)
  const exitStartedRef = useRef(false)
  const rippleIdRef = useRef(0)

  const onStartExitRef = useRef(onStartExit)
  onStartExitRef.current = onStartExit
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const triggerSkip = useCallback(() => {
    if (finishedRef.current) return
    cancelledRef.current = true
    finishedRef.current = true
    if (!exitStartedRef.current) {
      exitStartedRef.current = true
      onStartExitRef.current()
    }
    onCompleteRef.current()
  }, [])

  // Show subtle "Bỏ qua" button after ~2s (or immediately on any screen tap)
  useEffect(() => {
    const id = window.setTimeout(() => setShowSkip(true), 2000)
    return () => window.clearTimeout(id)
  }, [])

  // Subtle 3D tilt following desktop cursor or mobile gyroscope
  useEffect(() => {
    if (reduceMotion) return
    let raf = 0
    let running = false

    const loop = (now: number) => {
      if (!document.hidden && tiltRef.current) {
        tickPointer(now)
        const ry = pointer.sx * 6.5
        const rx = -pointer.sy * 5.2
        tiltRef.current.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
      }
      raf = requestAnimationFrame(loop)
    }

    const start = () => {
      if (running || document.hidden) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    start()
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [reduceMotion])

  // Particle shatter burst: turns the glowing result number into rising sparks that morph into falling snow
  const launchShatter = useCallback(() => {
    const canvas = shatterCanvasRef.current
    const el = displayRef.current
    if (!canvas || !el) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const rect = el.getBoundingClientRect()
    const mobile = w < 640
    const count = tier === 'low' || tier === 'none' ? 68 : mobile ? 105 : 148

    const particles: ShatterParticle[] = Array.from({ length: count }, (_, i) => {
      // Cluster more tightly toward the right side where the result digits sit
      const rx = Math.pow(Math.random(), 0.72)
      const x = rect.left + rect.width * (0.35 + rx * 0.65)
      const y = rect.top + rect.height * (0.18 + Math.random() * 0.64)
      const spread = (Math.random() - 0.5) * 180
      return {
        x,
        y,
        vx: spread * 0.9,
        vy: -(85 + Math.random() * 190),
        size: 1.8 + Math.random() * 3.4,
        alpha: 0.92,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        gold: i % 5 === 0,
      }
    })

    let last = 0
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      ctx.clearRect(0, 0, w, h)

      let alive = 0
      for (const p of particles) {
        p.life += dt
        if (p.life >= p.maxLife) continue
        alive++

        const prog = p.life / p.maxLife
        // First rise gently as sparks, then gravity bends them into soft falling snow
        p.vy += 210 * dt
        p.vx *= 0.975
        p.x += (p.vx + Math.sin(p.life * 3.8 + p.phase) * 20) * dt
        p.y += p.vy * dt

        const fade = prog < 0.15 ? 1 : Math.max(0, 1 - (prog - 0.15) / 0.85)
        ctx.globalAlpha = fade * p.alpha
        ctx.fillStyle = p.gold && prog < 0.5 ? '#ffd166' : '#eef3f6'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (0.55 + fade * 0.55), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      if (alive > 0 && !finishedRef.current) {
        shatterRafRef.current = requestAnimationFrame(tick)
      } else {
        ctx.clearRect(0, 0, w, h)
      }
    }

    shatterRafRef.current = requestAnimationFrame(tick)
  }, [tier])

  // Automated typing state-machine engine
  useEffect(() => {
    cancelledRef.current = false
    finishedRef.current = false
    exitStartedRef.current = false

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        let elapsed = 0
        const chunk = 50
        const step = () => {
          if (cancelledRef.current) return resolve()
          if (!document.hidden) elapsed += chunk
          if (elapsed >= ms) return resolve()
          window.setTimeout(step, chunk)
        }
        window.setTimeout(step, chunk)
      })

    // Reduced-motion mode: skip auto-typing, show final result + caption briefly, then fade out
    if (reduceMotion) {
      const { state, caption: finalCap } = evaluateScriptFinal(scriptSteps)
      setCalcState(state)
      if (finalCap) setCaption(finalCap)
      setPhase('glow')

      const runReduced = async () => {
        await sleep(2200)
        if (cancelledRef.current) return
        setPhase('exiting')
        if (!exitStartedRef.current) {
          exitStartedRef.current = true
          onStartExitRef.current()
        }
        await sleep(700)
        if (!cancelledRef.current && !finishedRef.current) {
          finishedRef.current = true
          onCompleteRef.current()
        }
      }
      void runReduced()
      return () => {
        cancelledRef.current = true
      }
    }

    const runAutoType = async () => {
      // Gentle opening beat so the user registers the Glass & Ice calculator
      await sleep(720)
      if (cancelledRef.current) return

      let currentState = createInitialCalcState()

      for (let si = 0; si < scriptSteps.length; si++) {
        const step = scriptSteps[si]
        const keys = parseCalcKeys(step.keys)

        // Fade out previous caption when starting a new step's typing
        if (si > 0) setCaption('')

        for (let ki = 0; ki < keys.length; ki++) {
          if (cancelledRef.current) return
          const k = keys[ki]

          // Visual key depression + ripple + fairy garland pulse + subtle sparkles + haptic
          setActiveKey(k)
          const rid = ++rippleIdRef.current
          setRippleTick({ key: k, id: rid })
          setBulbWaveTick((t) => t + 1)

          if (k === '=') {
            setGiftPopTick((t) => t + 1)
          }

          try {
            // Only vibrate after user gesture so Chromium never logs an intervention error
            if (navigator.userActivation?.hasBeenActive) {
              navigator.vibrate?.(8)
            }
          } catch {
            // vibrate unsupported or blocked
          }

          const btnEl = keyRefs.current[k]
          if (btnEl) {
            const r = btnEl.getBoundingClientRect()
            emitSparkles({
              x: r.left + r.width / 2,
              y: r.top + r.height / 2,
              count: k === '=' ? 9 : 4,
              power: k === '=' ? 190 : 120,
              colors:
                k === '='
                  ? ['#ffd166', '#ffffff', '#ff8a5b']
                  : ['#ffd166', '#cfe6ff', '#ffffff'],
            })
          }

          // Update calculator state machine
          currentState = stepCalc(currentState, k)
          setCalcState(currentState)

          if (currentState.isError) {
            setGlitching(true)
            window.setTimeout(() => setGlitching(false), 620)
          }

          // Key press visual duration (~120ms)
          await sleep(125)
          if (cancelledRef.current) return
          setActiveKey(null)

          // Remaining human-like jittered delay (total 220–320ms between keypresses)
          if (ki < keys.length - 1) {
            const jitter = 220 + Math.random() * 100 - 125
            await sleep(Math.max(95, jitter))
            if (cancelledRef.current) return
          }
        }

        // Step finished -> fade in caption and hold
        if (step.caption) {
          setCaption(step.caption)
        }
        await sleep(step.holdMs ?? 1200)
        if (cancelledRef.current) return
      }

      // Finale transition: glow & scale result ~1.15x -> shatter into rising snow particles -> crossfade to Gate (~1.5s)
      setPhase('glow')
      await sleep(520)
      if (cancelledRef.current) return

      launchShatter()
      setPhase('exiting')
      if (!exitStartedRef.current) {
        exitStartedRef.current = true
        onStartExitRef.current()
      }

      await sleep(1550)
      if (!cancelledRef.current && !finishedRef.current) {
        finishedRef.current = true
        onCompleteRef.current()
      }
    }

    void runAutoType()
    return () => {
      cancelledRef.current = true
      cancelAnimationFrame(shatterRafRef.current)
    }
  }, [scriptSteps, reduceMotion, launchShatter])

  const formattedDisplay = formatViDisplay(calcState.display)
  // Auto-shrink display font cleanly for long numbers (Vietnamese dots included)
  const displayLen = formattedDisplay.length
  const displayFontSize =
    displayLen <= 5
      ? 'clamp(2.5rem, 11vw, 3.6rem)'
      : displayLen <= 7
        ? 'clamp(2.15rem, 9.2vw, 3rem)'
        : displayLen <= 10
          ? 'clamp(1.75rem, 7.6vw, 2.45rem)'
          : 'clamp(1.45rem, 6.2vw, 2rem)'

  const isExiting = phase === 'exiting'
  const isGlowing = phase === 'glow'

  return (
    <>
      <motion.div
        className={`fixed inset-0 z-[84] flex flex-col items-center justify-center overflow-hidden px-4 ${
          isExiting ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
        initial={{ opacity: 1 }}
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{ duration: reduceMotion ? 0.65 : 1.5, ease: [0.4, 0, 0.2, 1] }}
        onPointerDown={() => {
          if (!isExiting) setShowSkip(true)
        }}
        role="region"
        aria-label="Màn hình mở đầu máy tính Giáng sinh"
      >
        {/* Deep Night Sky (#1c2f66 -> #0e1f45) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'var(--calc-sky-gradient)' }}
          aria-hidden="true"
        />

        {/* Soft Pale Moon (top-left) */}
        <div
          className="pointer-events-none absolute left-[7%] top-[6%] h-14 w-14 sm:left-[9%] sm:top-[7%] sm:h-20 sm:w-20"
          style={{
            animation: reduceMotion ? undefined : 'moon-float 9s ease-in-out infinite',
          }}
          aria-hidden="true"
        >
          <div
            className="absolute -inset-6 rounded-full blur-2xl"
            style={{ background: 'rgba(230, 233, 242, 0.26)' }}
          />
          <div
            className="relative h-full w-full rounded-full opacity-85"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, #ffffff 0%, var(--moon) 62%, var(--snow-shadow) 100%)',
              boxShadow: '0 0 28px rgba(230, 233, 242, 0.35)',
            }}
          />
        </div>

        {/* Twinkling Stars */}
        {INTRO_STARS.map((s, i) => (
          <svg
            key={`cstar-${i}`}
            viewBox="0 0 24 24"
            className="pointer-events-none absolute"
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
            aria-hidden="true"
          >
            <path d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6 Z" />
          </svg>
        ))}

        {/* Calculator 3D Tilt & Exit Wrapper */}
        <motion.div
          className="relative z-10 w-[90vw] max-w-[400px]"
          animate={
            isExiting
              ? { scale: reduceMotion ? 1 : 0.88, opacity: 0, y: reduceMotion ? 0 : 14 }
              : { scale: 1, opacity: 1, y: 0 }
          }
          transition={{ duration: reduceMotion ? 0.55 : 1.05, ease: [0.32, 0.72, 0, 1] }}
        >
          <div
            ref={tiltRef}
            className="relative will-change-transform"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Glass & Ice Calculator Body */}
            <div
              className="relative overflow-hidden px-4 pb-5 pt-9 sm:px-5 sm:pb-6 sm:pt-10"
              style={{
                background: 'var(--calc-body)',
                backdropFilter: 'blur(var(--calc-blur))',
                WebkitBackdropFilter: 'blur(var(--calc-blur))',
                border: '1.5px solid var(--calc-border)',
                borderRadius: 'var(--calc-radius)',
                boxShadow: 'var(--calc-shadow)',
              }}
            >
              {/* Soft icy specular sheen */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(255,255,255,0.18) 0%, transparent 42%, rgba(79,140,204,0.12) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Top Dripping Snow Cap ("Mũ tuyết" matching Scene 3 icing) */}
              <svg
                viewBox="0 0 400 44"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[34px] w-full sm:h-[38px]"
                style={{ filter: 'drop-shadow(0 4px 8px rgba(14, 31, 69, 0.35))' }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="calcSnowCap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="70%" stopColor="var(--snow)" />
                    <stop offset="100%" stopColor="var(--snow-shadow)" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 0 H400 V15
                     C386 15, 384 31, 372 31 C360 31, 358 15, 344 15
                     C330 15, 328 38, 314 38 C300 38, 298 16, 282 16
                     C268 16, 266 28, 252 28 C238 28, 236 14, 218 14
                     C204 14, 200 40, 186 40 C172 40, 170 16, 152 16
                     C138 16, 134 30, 120 30 C106 30, 102 14, 84 14
                     C70 14, 66 36, 52 36 C38 36, 36 16, 22 16
                     C10 16, 6 26, 0 24 Z"
                  fill="url(#calcSnowCap)"
                />
              </svg>

              {/* Top Fairy Garland — pulses in a wave on every keypress */}
              <div
                className="pointer-events-none absolute inset-x-3 top-[18px] z-30 flex items-center justify-between sm:inset-x-4 sm:top-[20px]"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 360 16"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-x-0 top-0.5 h-3 w-full"
                >
                  <path
                    d="M0 3 Q90 12 180 4 T360 4"
                    fill="none"
                    stroke="rgba(14, 31, 69, 0.55)"
                    strokeWidth="1.2"
                  />
                </svg>
                {Array.from({ length: GARLAND_BULB_COUNT }, (_, i) => {
                  const sag = Math.sin((i / (GARLAND_BULB_COUNT - 1)) * Math.PI) * 5
                  return (
                    <span
                      key={`${i}-${bulbWaveTick}`}
                      className="relative h-2.5 w-2.5 rounded-full"
                      style={{
                        top: sag,
                        background:
                          'radial-gradient(circle at 40% 35%, #ffffff 0%, var(--gold) 58%, var(--warm-from) 100%)',
                        boxShadow: '0 0 9px var(--gold), 0 0 16px rgba(255, 209, 102, 0.65)',
                        animation:
                          bulbWaveTick > 0 && !reduceMotion
                            ? `calc-fairy-pulse 0.42s ease-out ${(i * 22).toFixed(0)}ms`
                            : undefined,
                      }}
                    />
                  )
                })}
              </div>

              {/* Frosted Window Display Screen */}
              <div
                className="relative z-10 mt-2 flex min-h-[126px] flex-col justify-between overflow-hidden rounded-[22px] px-4 py-3.5 text-right sm:min-h-[138px] sm:px-5 sm:py-4"
                style={{
                  background: 'var(--calc-screen)',
                  border: '1px solid rgba(255, 255, 255, 0.24)',
                  boxShadow:
                    'inset 0 2px 14px rgba(6, 14, 36, 0.55), inset 0 -1px 0 rgba(255, 255, 255, 0.14)',
                }}
              >
                {/* Tiny frost edge highlights inside screen corners */}
                <span
                  className="pointer-events-none absolute left-0 top-0 h-8 w-16 rounded-br-full opacity-20 blur-md"
                  style={{ background: 'var(--snow)' }}
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute right-0 top-0 h-6 w-14 rounded-bl-full opacity-15 blur-md"
                  style={{ background: 'var(--sky-mist)' }}
                  aria-hidden="true"
                />

                {/* Subtle expression echo */}
                <div className="min-h-[1.25rem] font-calc text-xs font-medium tracking-wide text-textSoft tabular sm:text-sm">
                  {calcState.expression || '\u00A0'}
                </div>

                {/* Main glowing Space Grotesk tabular display */}
                <div
                  ref={displayRef}
                  className="flex min-h-[3.5rem] items-center justify-end sm:min-h-[4rem]"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <motion.span
                    className="inline-block whitespace-nowrap font-calc font-bold leading-none tabular"
                    style={{
                      fontSize: displayFontSize,
                      color: 'var(--calc-display-color)',
                      textShadow: isGlowing
                        ? '0 0 28px rgba(255, 255, 255, 0.95), 0 0 48px rgba(255, 209, 102, 0.78)'
                        : 'var(--calc-display-glow)',
                      animation: glitching ? 'calc-rgb-glitch 0.55s steps(2, end)' : undefined,
                    }}
                    animate={{
                      scale: isGlowing ? 1.15 : 1,
                      opacity: isExiting && !reduceMotion ? 0 : 1,
                    }}
                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {formattedDisplay}
                  </motion.span>
                </div>

                {/* Handwritten Dancing Script caption below number */}
                <div className="mt-1.5 flex min-h-[2.6rem] items-end justify-end">
                  <AnimatePresence mode="wait">
                    {caption && (
                      <motion.p
                        key={caption}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.32, ease: 'easeOut' }}
                        className="max-w-full break-words text-right font-hand text-[17px] font-bold leading-snug text-gold sm:text-[19px]"
                        style={{
                          textShadow: '0 2px 10px rgba(14, 31, 69, 0.75)',
                        }}
                      >
                        {caption}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Keypad Grid (5 rows x 4 cols) */}
              <div
                className="relative z-10 mt-4 grid grid-cols-4 gap-2.5 sm:mt-5 sm:gap-3"
                role="group"
                aria-label="Bàn phím máy tính"
              >
                {KEY_LAYOUT.map((k) => {
                  const isPressed = activeKey === k.id
                  const hasRipple = rippleTick?.key === k.id
                  const isOp = k.kind === 'op'
                  const isEquals = k.kind === 'equals'
                  const isFunc = k.kind === 'func'

                  return (
                    <button
                      key={k.id}
                      ref={(el) => {
                        keyRefs.current[k.id] = el
                      }}
                      type="button"
                      tabIndex={-1}
                      aria-label={k.ariaLabel}
                      className={`relative flex select-none items-center justify-center overflow-hidden font-calc font-semibold transition-transform duration-100 ${
                        k.colSpan === 2 ? 'col-span-2' : ''
                      } ${
                        isOp
                          ? 'aspect-square rounded-full text-xl text-navy sm:text-2xl'
                          : isEquals
                            ? 'h-full min-h-[58px] rounded-[20px] text-2xl text-white'
                            : 'aspect-square rounded-[18px] text-lg text-white sm:text-xl'
                      }`}
                      style={{
                        transform: isPressed ? 'scale(0.94)' : 'scale(1)',
                        ...(isOp
                          ? {
                              background:
                                'radial-gradient(circle at 32% 28%, #ffe599 0%, var(--warm-to) 32%, var(--warm-from) 72%, var(--christmas-red) 100%)',
                              border: '1.5px solid rgba(255, 255, 255, 0.58)',
                              boxShadow:
                                '0 8px 18px rgba(14, 31, 69, 0.36), inset 0 2px 4px rgba(255, 255, 255, 0.65)',
                            }
                          : isEquals
                            ? {
                                background:
                                  'linear-gradient(155deg, #e55950 0%, var(--christmas-red) 55%, #a82b24 100%)',
                                border: '1.5px solid rgba(255, 209, 102, 0.78)',
                                boxShadow:
                                  '0 10px 26px rgba(214, 69, 61, 0.48), 0 0 22px rgba(255, 209, 102, 0.32), inset 0 1.5px 0 rgba(255, 255, 255, 0.35)',
                              }
                            : {
                                background: 'var(--ice-key-bg)',
                                border: '1px solid var(--ice-key-border)',
                                boxShadow:
                                  'var(--ice-key-highlight), 0 6px 16px rgba(6, 14, 36, 0.25)',
                                color: isFunc ? 'var(--sky-horizon)' : 'var(--text)',
                              }),
                      }}
                    >
                      {/* Glossy bauble cap & highlight for operator keys */}
                      {isOp && (
                        <>
                          <span
                            className="pointer-events-none absolute top-1 h-2 w-4 rounded-full bg-white/55 blur-[1px]"
                            style={{ left: '22%', transform: 'rotate(-24deg)' }}
                            aria-hidden="true"
                          />
                          <span
                            className="pointer-events-none absolute -top-0.5 left-1/2 h-2 w-3 -translate-x-1/2 rounded-b-sm bg-gold/90"
                            aria-hidden="true"
                          />
                        </>
                      )}

                      {/* Gift box gold ribbons, tiny corner bow & light flash for "=" */}
                      {isEquals && (
                        <>
                          {/* Vertical & horizontal gold ribbons */}
                          <span
                            className="pointer-events-none absolute inset-y-0 left-1/2 w-3.5 -translate-x-1/2 opacity-90"
                            style={{
                              background:
                                'linear-gradient(90deg, #e5b242, var(--gold), #e5b242)',
                            }}
                            aria-hidden="true"
                          />
                          <span
                            className="pointer-events-none absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 opacity-85"
                            style={{
                              background:
                                'linear-gradient(180deg, #e5b242, var(--gold), #e5b242)',
                            }}
                            aria-hidden="true"
                          />
                          {/* Small golden bow popping up when "=" is pressed */}
                          <motion.span
                            key={`bow-${giftPopTick}`}
                            className="pointer-events-none absolute right-2 top-1 flex h-4 w-7 items-center justify-center"
                            initial={false}
                            animate={
                              giftPopTick > 0
                                ? { y: [0, -10, 0], rotate: [0, -14, 0], scale: [1, 1.32, 1] }
                                : undefined
                            }
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            aria-hidden="true"
                          >
                            <span className="h-3 w-3 -rotate-12 rounded-full border-2 border-gold bg-gold/30" />
                            <span className="-ml-0.5 h-3 w-3 rotate-12 rounded-full border-2 border-gold bg-gold/30" />
                          </motion.span>
                          {/* Light flash burst when "=" is pressed */}
                          {giftPopTick > 0 && (
                            <span
                              key={`flash-${giftPopTick}`}
                              className="pointer-events-none absolute inset-0 rounded-full"
                              style={{
                                background:
                                  'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,209,102,0.7) 40%, transparent 72%)',
                                animation: 'gift-key-flash 0.5s ease-out forwards',
                              }}
                              aria-hidden="true"
                            />
                          )}
                        </>
                      )}

                      {/* Golden flash tint on key press */}
                      {isPressed && (
                        <span
                          className="pointer-events-none absolute inset-0 rounded-[inherit]"
                          style={{
                            background: 'rgba(255, 209, 102, 0.34)',
                          }}
                          aria-hidden="true"
                        />
                      )}

                      {/* Circular ripple wave on key press */}
                      {hasRipple && (
                        <span
                          key={rippleTick.id}
                          className="pointer-events-none absolute h-8 w-8 rounded-full border-2 border-gold/80 bg-white/25"
                          style={{ animation: 'calc-ripple 0.38s ease-out forwards' }}
                          aria-hidden="true"
                        />
                      )}

                      <span
                        className={`relative z-10 ${
                          isEquals
                            ? 'rounded-full bg-navy/35 px-3 py-0.5 text-xl font-bold text-white backdrop-blur-[2px]'
                            : ''
                        }`}
                      >
                        {k.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Subtle "Bỏ qua" button at bottom (appears after ~2s or immediately on screen tap) */}
        <AnimatePresence>
          {showSkip && !isExiting && (
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                triggerSkip()
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 0.72, y: 0 }}
              exit={{ opacity: 0 }}
              whileHover={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
              className="fixed bottom-[calc(max(1rem,var(--safe-bottom))+6px)] z-30 min-h-[44px] rounded-pill px-5 font-body text-sm font-medium text-textSoft transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white"
              aria-label="Bỏ qua phần mở đầu máy tính"
            >
              {content.calc.skipLabel} →
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Canvas for result-number shatter particles rising & morphing into falling snow */}
      <canvas
        ref={shatterCanvasRef}
        className="pointer-events-none fixed inset-0 z-[88] h-full w-full"
        aria-hidden="true"
      />
    </>
  )
}
