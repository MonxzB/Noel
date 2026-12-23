import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { playTingChime } from '../../lib/chime'
import { goldConfetti } from '../../lib/confetti'
import { emitSparkles } from '../../lib/events'
import Background from '../background/Background'

interface Props {
  onNext: () => void
}

type BoxContentItem =
  | { kind: 'wish'; label: string; text: string; image?: undefined }
  | { kind: 'gift'; label: string; text: string; image: string }

type SeqPhase =
  | 'intro'
  | 'shake'
  | 'lid'
  | 'rise'
  | 'hold'
  | 'return'
  | 'gap'
  | 'outro'
  | 'done'

interface BoxPalette {
  body: string
  lid: string
  ribbon: string
  shadow: string
}

const BOX_PALETTES: BoxPalette[] = [
  { body: 'linear-gradient(155deg, #e45c53, #d6453d 55%, #a12822)', lid: 'linear-gradient(155deg, #eb6d64, #d6453d)', ribbon: 'linear-gradient(90deg, #e5b242, #ffd166, #e5b242)', shadow: 'rgba(214, 69, 61, 0.35)' },
  { body: 'linear-gradient(155deg, #27845b, #1f6b4a 55%, #12462f)', lid: 'linear-gradient(155deg, #319a6b, #1f6b4a)', ribbon: 'linear-gradient(90deg, #e5b242, #ffd166, #e5b242)', shadow: 'rgba(31, 107, 74, 0.35)' },
  { body: 'linear-gradient(155deg, #3c9fb0, #2f8a9a 55%, #1f5f6b)', lid: 'linear-gradient(155deg, #4cb4c6, #2f8a9a)', ribbon: 'linear-gradient(90deg, #eef3f6, #ffffff, #cfe0ee)', shadow: 'rgba(47, 138, 154, 0.38)' },
  { body: 'linear-gradient(155deg, #ff9d74, #ff8a5b 55%, #d9643a)', lid: 'linear-gradient(155deg, #ffb08c, #ff8a5b)', ribbon: 'linear-gradient(90deg, #ffe699, #ffd166, #e5b242)', shadow: 'rgba(255, 138, 91, 0.38)' },
  { body: 'linear-gradient(155deg, #2b4f95, #1e3a73 55%, #0e1f45)', lid: 'linear-gradient(155deg, #3a64b8, #244586)', ribbon: 'linear-gradient(90deg, #e5b242, #ffd166, #e5b242)', shadow: 'rgba(14, 31, 69, 0.45)' },
  { body: 'linear-gradient(155deg, #f8fafc, #eef3f6 58%, #cfe0ee)', lid: 'linear-gradient(155deg, #ffffff, #eef3f6)', ribbon: 'linear-gradient(90deg, #c03932, #d6453d, #e45c53)', shadow: 'rgba(159, 198, 230, 0.45)' },
]

const SESSION_ORDER_KEY = 'christmas-chain:scene2-order-v1'
const SESSION_OPENED_KEY = 'christmas-chain:scene2-opened-v1'

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function loadSessionOrder(count: number): number[] {
  try {
    const raw = sessionStorage.getItem(SESSION_ORDER_KEY)
    if (raw) {
      const arr = JSON.parse(raw) as unknown
      if (Array.isArray(arr) && arr.length === count && arr.every((n) => typeof n === 'number')) {
        return arr
      }
    }
  } catch {
    /* ignore */
  }
  const indices = Array.from({ length: count }, (_, i) => i)
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[indices[i], indices[j]] = [indices[j], indices[i]]
  }
  try {
    sessionStorage.setItem(SESSION_ORDER_KEY, JSON.stringify(indices))
  } catch {
    /* ignore */
  }
  return indices
}

function loadSessionOpened(): number[] {
  try {
    const raw = sessionStorage.getItem(SESSION_OPENED_KEY)
    if (raw) {
      const arr = JSON.parse(raw) as unknown
      if (Array.isArray(arr)) return arr.filter((n): n is number => typeof n === 'number')
    }
  } catch {
    /* ignore */
  }
  return []
}

function saveSessionOpened(opened: number[]) {
  try {
    sessionStorage.setItem(SESSION_OPENED_KEY, JSON.stringify(opened))
  } catch {
    /* ignore */
  }
}

function calcHoldDurationMs(item: BoxContentItem): number {
  const t = content.scene2Timing
  if (item.kind === 'gift') return t.giftHoldMs
  return clamp(t.holdBaseMs + t.holdPerCharMs * item.text.length, t.holdMinMs, t.holdMaxMs)
}

/** Decorative sagging fairy-light wire with glowing warm bulbs + optional bright sweep wave. */
function FairyWire({ flare, sweep }: { flare: boolean; sweep: boolean }) {
  const bulbs = [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92]
  const sag = 34
  const getY = (t: number) => (1 - t) * (1 - t) * 8 + 2 * (1 - t) * t * sag + t * t * 8

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-10 w-full overflow-visible" aria-hidden="true">
      <svg viewBox="0 0 600 44" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <filter id="s2WireGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d={`M 0,8 Q 300,${sag} 600,8`}
          fill="none"
          stroke="rgba(14, 31, 69, 0.55)"
          strokeWidth="2.2"
        />
        <path
          d={`M 0,8 Q 300,${sag} 600,8`}
          fill="none"
          stroke={flare ? 'rgba(255, 224, 130, 0.95)' : 'rgba(255, 209, 102, 0.45)'}
          strokeWidth={flare ? '2.4' : '1.1'}
          filter={flare ? 'url(#s2WireGlow)' : undefined}
        />
        {bulbs.map((t, i) => {
          const cx = t * 600
          const cy = getY(t) + 2
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={flare || sweep ? 5.2 : 3.8}
              fill={sweep ? '#ffffff' : '#ffe082'}
              filter="url(#s2WireGlow)"
              style={{
                transformOrigin: `${cx}px ${cy}px`,
                transition: sweep
                  ? `all 260ms ease ${i * 75}ms`
                  : 'all 320ms ease',
                opacity: flare || sweep ? 1 : 0.72,
              }}
            />
          )
        })}
      </svg>
    </div>
  )
}

interface GiftBoxTileProps {
  index: number
  palette: BoxPalette
  isOpened: boolean
  isActive: boolean
  isDimmed: boolean
  phase: SeqPhase
  outroBounce: boolean
  reduceMotion: boolean
  onClick: () => void
  buttonRef: (el: HTMLButtonElement | null) => void
}

function GiftBoxTile({
  index,
  palette,
  isOpened,
  isActive,
  isDimmed,
  phase,
  outroBounce,
  reduceMotion,
  onClick,
  buttonRef,
}: GiftBoxTileProps) {
  const isShaking = isActive && phase === 'shake' && !reduceMotion
  const lidOpen = isOpened || (isActive && (phase === 'lid' || phase === 'rise' || phase === 'hold' || phase === 'return'))
  const showRays = isActive && (phase === 'lid' || phase === 'rise') && !reduceMotion

  const swayDelay = `${(index * 0.35).toFixed(2)}s`

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      data-gift-box={index + 1}
      data-opened={isOpened ? 'true' : 'false'}
      aria-label={`Hộp quà số ${index + 1}${isOpened ? ' (đã mở — chạm để xem lại)' : ''}`}
      className="group relative flex h-[112px] w-[96px] cursor-pointer flex-col items-center justify-end rounded-2xl focus-visible:outline-white sm:h-[132px] sm:w-[116px] lg:h-[144px] lg:w-[128px]"
      animate={{
        opacity: isDimmed ? 0.55 : 1,
        scale: isActive ? 1.07 : outroBounce && !reduceMotion ? [1, 1.08, 1] : 1,
        y: outroBounce && !reduceMotion ? [0, -10, 0] : 0,
      }}
      transition={
        outroBounce
          ? { duration: 0.55, delay: index * 0.06, ease: 'easeOut' }
          : { duration: 0.28, ease: 'easeOut' }
      }
      style={{
        filter: isActive ? 'drop-shadow(0 0 22px rgba(255, 209, 102, 0.65))' : undefined,
      }}
    >
      {/* Hanging string from wire */}
      <span
        className="pointer-events-none absolute -top-5 left-1/2 h-6 w-[1.5px] -translate-x-1/2 bg-gold/65"
        aria-hidden="true"
      />

      {/* Light rays burst when lid pops */}
      {showRays && (
        <motion.div
          className="pointer-events-none absolute left-1/2 top-[34%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,232,160,0.72) 0deg 8deg, transparent 8deg 24deg)',
            WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 68%)',
            maskImage: 'radial-gradient(circle, #000 0%, transparent 68%)',
          }}
          initial={{ opacity: 0, scale: 0.35, rotate: 0 }}
          animate={{ opacity: [0, 1, 0.2], scale: [0.35, 1.35, 1.5], rotate: 38 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          aria-hidden="true"
        />
      )}

      {/* Gentle swaying inner wrapper */}
      <motion.div
        className="relative h-[86px] w-[82px] sm:h-[100px] sm:w-[96px] lg:h-[110px] lg:w-[106px]"
        animate={
          isShaking
            ? { rotate: [0, -8, 8, -7, 7, -3, 0] }
            : reduceMotion
              ? { rotate: 0 }
              : { rotate: [-2.2, 2.2, -2.2] }
        }
        transition={
          isShaking
            ? { duration: 0.45, ease: 'easeInOut' }
            : { duration: 3.4 + (index % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: Number(swayDelay.replace('s', '')) }
        }
      >
        {/* Inner warm glow visible when opened */}
        {lidOpen && (
          <div
            className="pointer-events-none absolute inset-x-1 -top-2 h-8 rounded-full blur-md"
            style={{ background: 'rgba(255, 224, 130, 0.75)' }}
            aria-hidden="true"
          />
        )}

        {/* Gift Box Body */}
        <div
          className="absolute bottom-0 left-[6%] right-[6%] h-[70%] overflow-hidden rounded-[12px] border border-white/25"
          style={{
            background: palette.body,
            boxShadow: `0 12px 24px ${palette.shadow}, inset 0 1.5px 0 rgba(255,255,255,0.28)`,
          }}
        >
          {/* Vertical ribbon */}
          <span
            className="absolute inset-y-0 left-1/2 w-[18%] -translate-x-1/2"
            style={{ background: palette.ribbon }}
          />
          {/* Subtle highlight */}
          <span
            className="absolute inset-0"
            style={{ background: 'linear-gradient(125deg, rgba(255,255,255,0.22), transparent 45%)' }}
          />
          {/* Number badge */}
          <span className="absolute bottom-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full bg-navy/55 font-calc text-[10px] font-bold text-white backdrop-blur-[2px]">
            {isOpened ? '✓' : index + 1}
          </span>
        </div>

        {/* Gift Box Lid + Bow */}
        <motion.div
          className="absolute left-0 right-0 top-[18%] h-[22%] origin-bottom-left"
          animate={
            lidOpen
              ? reduceMotion
                ? { opacity: 0.25 }
                : { y: -26, x: -6, rotate: -34, opacity: 0.92 }
              : { y: 0, x: 0, rotate: 0, opacity: 1 }
          }
          transition={{ duration: reduceMotion ? 0.2 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="relative h-full w-full overflow-hidden rounded-[8px] border border-white/30 shadow-md"
            style={{ background: palette.lid }}
          >
            <span
              className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2"
              style={{ background: palette.ribbon }}
            />
          </div>
          {/* Bow */}
          <motion.div
            className="pointer-events-none absolute -top-[72%] left-1/2 h-[95%] w-[58%] -translate-x-1/2"
            animate={lidOpen && !reduceMotion ? { rotate: 16, scale: 1.05 } : { rotate: 0, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <span className="absolute left-[4%] top-[12%] h-[76%] w-[44%] -rotate-[24deg] rounded-[50%_50%_40%_60%] border-[4px] border-gold sm:border-[5px]" />
            <span className="absolute right-[4%] top-[12%] h-[76%] w-[44%] rotate-[24deg] rounded-[50%_50%_40%_60%] border-[4px] border-gold sm:border-[5px]" />
            <span
              className="absolute left-1/2 top-[48%] h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-gold sm:h-3 sm:w-3"
              style={{ boxShadow: '0 0 8px var(--gold)' }}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.button>
  )
}

export default function Scene2GiftBoxes({ onNext }: Props) {
  const { reduceMotion, musicOn } = useApp()
  const timing = content.scene2Timing
  const cfg = content.scene2Boxes
  const boxCount = cfg.items.length // 6

  // Stable randomized content mapping persisted in sessionStorage
  const order = useMemo(() => loadSessionOrder(boxCount), [boxCount])
  const boxContents: BoxContentItem[] = useMemo(
    () => order.map((itemIdx) => cfg.items[itemIdx] as BoxContentItem),
    [order, cfg.items]
  )

  const initialOpened = useMemo(() => loadSessionOpened(), [])
  const alreadyCompleted = initialOpened.length >= boxCount

  const [opened, setOpened] = useState<number[]>(initialOpened)
  const [phase, setPhase] = useState<SeqPhase>(alreadyCompleted ? 'done' : 'intro')
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  const [held, setHeld] = useState(false)
  const [outroCancelled, setOutroCancelled] = useState(alreadyCompleted)
  const [showSkip, setShowSkip] = useState(false)
  const [sweepWire, setSweepWire] = useState(false)
  const [holdProgress, setHoldProgress] = useState(0) // 0..1 remaining progress indicator
  const [typedTitle, setTypedTitle] = useState(reduceMotion ? cfg.title : '')
  const [liveText, setLiveText] = useState('')

  const boxRefs = useRef<(HTMLButtonElement | null)[]>([])
  const phaseRef = useRef<SeqPhase>(phase)
  phaseRef.current = phase
  const activeIdxRef = useRef<number | null>(activeIdx)
  activeIdxRef.current = activeIdx
  const openedRef = useRef<number[]>(opened)
  openedRef.current = opened
  const heldRef = useRef(held)
  heldRef.current = held
  const outroCancelledRef = useRef(outroCancelled)
  outroCancelledRef.current = outroCancelled
  const elapsedRef = useRef(0)
  const skipTimerRef = useRef(0)
  const confettiFiredRef = useRef(false)
  const advancedRef = useRef(false)

  const goNextScene = useCallback(() => {
    if (advancedRef.current) return
    advancedRef.current = true
    onNext()
  }, [onNext])

  const markOpened = useCallback((idx: number) => {
    setOpened((prev) => {
      if (prev.includes(idx)) return prev
      const next = [...prev, idx]
      saveSessionOpened(next)
      return next
    })
  }, [])

  // Typewriter title animation
  useEffect(() => {
    if (reduceMotion) {
      setTypedTitle(cfg.title)
      return
    }
    let i = 0
    const id = window.setInterval(() => {
      i++
      setTypedTitle(cfg.title.slice(0, i))
      if (i >= cfg.title.length) window.clearInterval(id)
    }, 55)
    return () => window.clearInterval(id)
  }, [cfg.title, reduceMotion])

  const findNextUnopened = useCallback(
    (afterIdx: number | null): number | null => {
      const doneSet = new Set(openedRef.current)
      // Prefer unopened boxes strictly after current position, then wrap from 0
      const start = afterIdx === null ? 0 : afterIdx + 1
      for (let i = start; i < boxCount; i++) {
        if (!doneSet.has(i)) return i
      }
      for (let i = 0; i < boxCount; i++) {
        if (!doneSet.has(i)) return i
      }
      return null
    },
    [boxCount]
  )

  const fireBoxBurst = useCallback(
    (idx: number) => {
      if (musicOn) playTingChime(0.12)
      const el = boxRefs.current[idx]
      if (!el || reduceMotion) return
      const r = el.getBoundingClientRect()
      emitSparkles({
        x: r.left + r.width / 2,
        y: r.top + r.height * 0.35,
        count: 16,
        power: 220,
        colors: ['#ffd166', '#ffffff', '#ff8a5b', '#9fc6e6'],
      })
    },
    [musicOn, reduceMotion]
  )

  const jumpToBox = useCallback(
    (idx: number, isManualReview = false) => {
      // If reviewing during outro, cancel auto-advance permanently and show "Tiếp tục →"
      if (phaseRef.current === 'outro' || phaseRef.current === 'done' || isManualReview) {
        setOutroCancelled(true)
        outroCancelledRef.current = true
      }
      setHeld(false)
      heldRef.current = false
      setHoldProgress(0)
      elapsedRef.current = 0
      setActiveIdx(idx)
      activeIdxRef.current = idx
      setPhase(reduceMotion ? 'rise' : 'shake')
      phaseRef.current = reduceMotion ? 'rise' : 'shake'
      if (reduceMotion) {
        markOpened(idx)
        setLiveText(boxContents[idx].text)
      }
    },
    [reduceMotion, markOpened, boxContents]
  )

  const skipCurrentHold = useCallback(() => {
    const p = phaseRef.current
    if (p === 'intro') {
      const next = findNextUnopened(null)
      if (next !== null) jumpToBox(next)
      return
    }
    if (p === 'shake' || p === 'lid' || p === 'rise' || p === 'hold') {
      setHeld(false)
      heldRef.current = false
      elapsedRef.current = 0
      setPhase('return')
      phaseRef.current = 'return'
      return
    }
    if (p === 'outro' || p === 'done') {
      goNextScene()
    }
  }, [findNextUnopened, jumpToBox, goNextScene])

  const toggleHold = useCallback(() => {
    if (phaseRef.current !== 'hold' && phaseRef.current !== 'rise') return
    setHeld((h) => !h)
  }, [])

  // Keyboard shortcuts: Space = hold/resume, ArrowRight = next, Escape = hold
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        toggleHold()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        skipCurrentHold()
      } else if (e.key === 'Escape') {
        if (phaseRef.current === 'hold' || phaseRef.current === 'rise') {
          setHeld(true)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleHold, skipCurrentHold])

  // Single rAF + delta Sequence Controller (pauses automatically when tab is hidden)
  useEffect(() => {
    let raf = 0
    let last = 0

    const tick = (now: number) => {
      const rawDt = last ? Math.min(80, now - last) : 16
      last = now

      if (!document.hidden) {
        // Show "Bỏ qua ›" after ~3s
        if (skipTimerRef.current < 3000) {
          skipTimerRef.current += rawDt
          if (skipTimerRef.current >= 3000) {
            setShowSkip(true)
          }
        }

        const p = phaseRef.current
        const curIdx = activeIdxRef.current

        if (p !== 'done' && !heldRef.current) {
          elapsedRef.current += rawDt
          const t = elapsedRef.current

          if (p === 'intro') {
            if (t >= timing.introMs) {
              const next = findNextUnopened(null)
              if (next === null) {
                setPhase('done')
                phaseRef.current = 'done'
                setOutroCancelled(true)
              } else {
                elapsedRef.current = 0
                setActiveIdx(next)
                activeIdxRef.current = next
                setPhase(reduceMotion ? 'rise' : 'shake')
                phaseRef.current = reduceMotion ? 'rise' : 'shake'
              }
            }
          } else if (p === 'shake' && curIdx !== null) {
            if (t >= timing.shakeMs) {
              elapsedRef.current = 0
              setPhase('lid')
              phaseRef.current = 'lid'
              fireBoxBurst(curIdx)
              markOpened(curIdx)
              setLiveText(boxContents[curIdx].text)
            }
          } else if (p === 'lid' && curIdx !== null) {
            if (t >= timing.lidMs) {
              elapsedRef.current = 0
              setPhase('rise')
              phaseRef.current = 'rise'
            }
          } else if (p === 'rise' && curIdx !== null) {
            if (t >= (reduceMotion ? 260 : timing.riseMs)) {
              if (reduceMotion) {
                markOpened(curIdx)
                setLiveText(boxContents[curIdx].text)
              }
              elapsedRef.current = 0
              setHoldProgress(0)
              setPhase('hold')
              phaseRef.current = 'hold'
            }
          } else if (p === 'hold' && curIdx !== null) {
            const holdMs = calcHoldDurationMs(boxContents[curIdx])
            const prog = clamp(t / holdMs, 0, 1)
            setHoldProgress(prog)
            if (t >= holdMs) {
              elapsedRef.current = 0
              setHoldProgress(1)
              setPhase('return')
              phaseRef.current = 'return'
            }
          } else if (p === 'return') {
            if (t >= (reduceMotion ? 220 : timing.returnMs)) {
              elapsedRef.current = 0
              setActiveIdx(null)
              activeIdxRef.current = null
              setHoldProgress(0)

              if (outroCancelledRef.current) {
                setPhase('done')
                phaseRef.current = 'done'
              } else {
                const next = findNextUnopened(curIdx)
                if (next === null) {
                  setPhase('outro')
                  phaseRef.current = 'outro'
                  if (!confettiFiredRef.current) {
                    confettiFiredRef.current = true
                    if (!reduceMotion) goldConfetti(false)
                  }
                } else {
                  setPhase('gap')
                  phaseRef.current = 'gap'
                }
              }
            }
          } else if (p === 'gap') {
            if (t >= timing.gapMs) {
              const next = findNextUnopened(curIdx)
              if (next === null) {
                elapsedRef.current = 0
                setPhase('outro')
                phaseRef.current = 'outro'
                if (!confettiFiredRef.current) {
                  confettiFiredRef.current = true
                  if (!reduceMotion) goldConfetti(false)
                }
              } else {
                elapsedRef.current = 0
                setActiveIdx(next)
                activeIdxRef.current = next
                setPhase(reduceMotion ? 'rise' : 'shake')
                phaseRef.current = reduceMotion ? 'rise' : 'shake'
              }
            }
          } else if (p === 'outro') {
            if (outroCancelledRef.current) {
              setPhase('done')
              phaseRef.current = 'done'
            } else {
              if (t >= Math.max(0, timing.outroMs - 700)) {
                setSweepWire(true)
              }
              if (t >= timing.outroMs) {
                setPhase('done')
                phaseRef.current = 'done'
                goNextScene()
              }
            }
          }
        }
      }

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [timing, reduceMotion, findNextUnopened, fireBoxBurst, markOpened, boxContents, goNextScene])

  const activeItem = activeIdx !== null ? boxContents[activeIdx] : null
  const showCard =
    activeItem !== null && (phase === 'rise' || phase === 'hold' || phase === 'return')
  const isOutro = phase === 'outro' || (phase === 'done' && opened.length >= boxCount)
  const wireFlare = phase === 'outro' || sweepWire

  return (
    <section
      className="relative flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden px-4 pb-[calc(max(1rem,var(--safe-bottom))+10px)] pt-[calc(max(1rem,var(--safe-top))+68px)] sm:pt-[calc(max(1rem,var(--safe-top))+54px)] select-none"
      aria-label="Cảnh 2: 6 hộp quà Giáng sinh tự động mở"
    >
      {/* Shared Winter Night Blue Background */}
      <Background variant="sky" showVillage showSnow showBokeh />

      {/* Screen-reader live region announcing opened wish/gift text */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveText}
      </div>

      {/* Header: Typewriter title + Subtitle */}
      <div className="relative z-20 flex max-w-xl flex-col items-center text-center">
        <h2
          className="min-h-[2.4rem] font-hand text-[27px] font-bold leading-tight text-white sm:text-5xl"
          style={{ textShadow: '0 4px 16px rgba(14, 31, 69, 0.72)' }}
        >
          {typedTitle}
          {typedTitle.length < cfg.title.length && (
            <span className="ml-0.5 inline-block h-7 w-[2px] animate-pulse bg-gold align-middle" />
          )}
        </h2>
        <p className="chip mt-2.5 text-xs font-medium text-white sm:text-sm">
          {cfg.subtitle}
        </p>
      </div>

      {/* 2 Sagging Fairy-Light Wires holding 6 Gift Boxes (1–3 top, 4–6 bottom) */}
      <div className="relative z-10 my-auto flex w-full max-w-[680px] flex-col gap-10 py-4 sm:gap-12">
        {[0, 1].map((row) => (
          <div key={row} className="relative pt-5">
            <FairyWire flare={wireFlare} sweep={sweepWire} />
            <div className="relative z-10 grid grid-cols-3 place-items-center gap-2 px-1 sm:gap-6">
              {[0, 1, 2].map((col) => {
                const idx = row * 3 + col
                const isOpened = opened.includes(idx)
                const isActive = activeIdx === idx
                const isDimmed = activeIdx !== null && activeIdx !== idx
                return (
                  <GiftBoxTile
                    key={idx}
                    index={idx}
                    palette={BOX_PALETTES[idx % BOX_PALETTES.length]}
                    isOpened={isOpened}
                    isActive={isActive}
                    isDimmed={isDimmed}
                    phase={phase}
                    outroBounce={phase === 'outro'}
                    reduceMotion={reduceMotion}
                    buttonRef={(el) => {
                      boxRefs.current[idx] = el
                    }}
                    onClick={() => {
                      if (phase === 'outro' || phase === 'done') {
                        jumpToBox(idx, true)
                      } else if (!opened.includes(idx)) {
                        jumpToBox(idx, false)
                      } else {
                        jumpToBox(idx, true)
                      }
                    }}
                  />
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Area: 6 Progress Dots, Visible Pause/Resume + Next Controls, Teaser & Continue */}
      <div className="relative z-20 flex w-full max-w-md flex-col items-center gap-3">
        {/* 6 Box Progress Dots */}
        <div className="flex items-center gap-2.5" aria-label={`Đã mở ${opened.length} trên ${boxCount} hộp quà`}>
          {Array.from({ length: boxCount }, (_, i) => {
            const isOpen = opened.includes(i)
            const isCur = activeIdx === i
            return (
              <span
                key={i}
                className="h-2.5 w-2.5 rounded-full transition-all duration-300"
                style={{
                  background: isCur
                    ? 'var(--gold)'
                    : isOpen
                      ? '#ffffff'
                      : 'rgba(255, 255, 255, 0.25)',
                  border: isCur ? '1.5px solid #ffffff' : '1px solid rgba(255,255,255,0.6)',
                  boxShadow: isCur ? '0 0 12px var(--gold)' : undefined,
                  transform: isCur ? 'scale(1.3)' : 'scale(1)',
                }}
              />
            )
          })}
        </div>

        {/* Teaser / Continue Button after all 6 boxes opened */}
        {isOutro ? (
          <div className="flex flex-col items-center gap-2.5">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-dark rounded-pill px-5 py-2 text-center font-hand text-xl font-bold text-gold sm:text-2xl"
            >
              {cfg.teaser}
            </motion.p>
            {outroCancelled && (
              <button
                type="button"
                onClick={goNextScene}
                className="btn-teal min-h-[44px] px-7 text-sm sm:text-base"
                aria-label={cfg.nextAriaLabel}
              >
                {cfg.continueLabel}
              </button>
            )}
          </div>
        ) : (
          /* Visible Pause / Resume & Skip-to-Next Controls (WCAG compliant >= 44px) */
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleHold}
              disabled={phase !== 'hold' && phase !== 'rise'}
              className="chip min-h-[44px] cursor-pointer px-4 text-xs font-semibold text-white transition-transform hover:scale-105 disabled:opacity-50"
              aria-pressed={held}
              aria-label={held ? 'Tiếp tục tự mở hộp' : 'Tạm dừng để đọc'}
            >
              <span aria-hidden="true">{held ? '▶' : '⏸'}</span>
              <span>{held ? 'Tiếp tục' : 'Tạm dừng'}</span>
            </button>

            <button
              type="button"
              onClick={skipCurrentHold}
              className="chip min-h-[44px] cursor-pointer px-4 text-xs font-semibold text-white transition-transform hover:scale-105"
              aria-label="Chuyển sang hộp tiếp theo"
            >
              <span>Tiếp</span>
              <span aria-hidden="true">➜</span>
            </button>
          </div>
        )}
      </div>

      {/* Subtle "Bỏ qua ›" button at bottom-right (after ~3s) */}
      <AnimatePresence>
        {cfg.allowSkip && showSkip && !outroCancelled && (
          <motion.button
            type="button"
            onClick={goNextScene}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.72 }}
            exit={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            className="fixed bottom-[calc(max(0.75rem,var(--safe-bottom))+4px)] right-[max(0.75rem,var(--safe-right))] z-[90] min-h-[44px] rounded-pill px-4 font-body text-xs font-medium text-textSoft transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white sm:text-sm"
            aria-label="Bỏ qua cảnh 6 hộp quà sang Cảnh 3"
          >
            {cfg.skipLabel}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Active Content Overlay Modal with Reading Progress Bar */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showCard && activeItem && (
              <motion.div
                className="fixed inset-0 z-[85] flex flex-col items-center justify-center px-4 backdrop-blur-[4px]"
                style={{ background: 'rgba(14, 31, 69, 0.56)' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: phase === 'return' ? 0 : 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0.18 : 0.35 }}
                onClick={toggleHold}
                role="dialog"
                aria-modal="false"
                aria-label={activeItem.label}
              >
                <motion.div
                  className="relative w-full max-w-[360px] cursor-pointer overflow-hidden rounded-[24px] p-6 text-center shadow-glass sm:max-w-[400px] sm:p-7"
                  style={{
                    background:
                      'linear-gradient(145deg, var(--paper-top) 0%, var(--paper-bottom) 100%)',
                    border: '2px solid rgba(255, 209, 102, 0.72)',
                  }}
                  initial={reduceMotion ? { opacity: 0 } : { scale: 0.42, y: 70, opacity: 0 }}
                  animate={
                    phase === 'return'
                      ? reduceMotion
                        ? { opacity: 0 }
                        : { scale: 0.42, y: 65, opacity: 0 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  exit={reduceMotion ? { opacity: 0 } : { scale: 0.42, y: 65, opacity: 0 }}
                  transition={{
                    duration: reduceMotion ? 0.2 : phase === 'return' ? timing.returnMs / 1000 : timing.riseMs / 1000,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleHold()
                  }}
                >
                  {/* Thin reading progress bar along top edge */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-navy/10"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full origin-left bg-teal transition-[transform] duration-75 ease-linear"
                      style={{ transform: `scaleX(${clamp(1 - holdProgress, 0, 1)})` }}
                    />
                  </div>

                  {/* Delicate inner frame */}
                  <div
                    className="pointer-events-none absolute inset-2.5 rounded-[18px]"
                    style={{ border: '1px solid var(--paper-accent)' }}
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold text-teal">
                    <span className="heading-eyebrow tracking-[0.2em]">
                      Hộp {(activeIdx ?? 0) + 1}/{boxCount}
                    </span>
                    <span>{activeItem.kind === 'gift' ? '🎁 Quà nhỏ' : '💌 Lời chúc'}</span>
                  </div>

                  {activeItem.kind === 'gift' && (
                    <div className="relative z-10 mx-auto mt-4 aspect-[4/3.6] w-[82%] overflow-hidden rounded-xl border border-navy/15 bg-white p-1.5 shadow-md">
                      <img
                        src={activeItem.image}
                        alt={activeItem.label}
                        className="h-full w-full rounded-lg object-cover object-top"
                      />
                    </div>
                  )}

                  <p className="relative z-10 mt-4 font-hand text-[24px] font-bold leading-relaxed text-navy sm:text-[27px]">
                    “{activeItem.text}”
                  </p>

                  <p className="relative z-10 mt-4 text-[11px] font-medium text-navy/65">
                    {held ? cfg.holdLabel : 'Chạm thẻ để giữ đọc • Bấm ➜ để sang hộp kế'}
                  </p>
                </motion.div>

                {/* Controls accessible directly below the active card */}
                <div
                  className="mt-4 flex items-center gap-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={toggleHold}
                    className="chip min-h-[44px] cursor-pointer px-4 text-xs font-semibold text-white transition-transform hover:scale-105"
                    aria-pressed={held}
                    aria-label={held ? 'Tiếp tục tự mở hộp' : 'Tạm dừng để đọc'}
                  >
                    <span aria-hidden="true">{held ? '▶' : '⏸'}</span>
                    <span>{held ? 'Tiếp tục' : 'Tạm dừng'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={skipCurrentHold}
                    className="chip min-h-[44px] cursor-pointer px-4 text-xs font-semibold text-white transition-transform hover:scale-105"
                    aria-label="Chuyển sang hộp tiếp theo"
                  >
                    <span>Tiếp</span>
                    <span aria-hidden="true">➜</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  )
}
