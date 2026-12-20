import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { pointer, requestGyroPermission, tickPointer } from '../../lib/pointer'
import { scrollToEl } from '../../lib/scroll'
import Background from '../background/Background'
import PhotoArtwork from './PhotoArtwork'

interface Props {
  onNext: () => void
}

interface HangingPhoto {
  id: string
  src: string
  title: string
  caption: string
  fallbackTheme: number
  tilt: number
}

interface WireStringConfig {
  id: number
  depth: 'far' | 'mid' | 'near'
  scale: number
  opacity: number
  parallaxRange: [number, number]
  sag: number // quadratic control point Y in 0..120 SVG space
}

const STRING_CONFIGS: WireStringConfig[] = [
  { id: 0, depth: 'mid', scale: 0.93, opacity: 0.94, parallaxRange: [-10, 14], sag: 100 },
  { id: 1, depth: 'near', scale: 1.0, opacity: 1, parallaxRange: [-22, 22], sag: 108 },
  { id: 2, depth: 'far', scale: 0.86, opacity: 0.86, parallaxRange: [-5, 8], sag: 96 },
  { id: 3, depth: 'near', scale: 1.02, opacity: 1, parallaxRange: [-24, 24], sag: 106 },
]

// Exact Y on quadratic Bézier M 0,14 Q 500,sag 1000,14 in 0..120 SVG units
function wireY(t: number, sag: number) {
  const mt = 1 - t
  return mt * mt * 14 + 2 * mt * t * sag + t * t * 14
}

/** Snappy natural Vietnamese reading time: ~0.85s fly-in + 3D flip + ~2.0–3.2s reading (~2.85–4.05s total). */
function calcReadDurationMs(caption: string) {
  const readMs = Math.max(2000, Math.min(3200, 1350 + caption.length * 26))
  return 850 + readMs
}

/** Wooden clothespin holding a polaroid on the fairy wire. */
function WoodenPin() {
  return (
    <span
      className="pointer-events-none absolute -top-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
      aria-hidden="true"
    >
      <span className="h-7 w-2.5 rounded-[2px] border border-[#7c4a1d]/70 bg-gradient-to-b from-[#edc58d] via-[#cc904c] to-[#9b6127] shadow-md sm:h-8 sm:w-3" />
      <span className="-mt-4 h-[2px] w-3 bg-[#475569] sm:w-3.5" />
    </span>
  )
}

interface StringBandProps {
  cfg: WireStringConfig
  photos: HangingPhoto[]
  selectedId: string | null
  windRef: React.MutableRefObject<{ x: number; y: number; vx: number; ts: number }>
  onSelect: (photo: HangingPhoto) => void
  reduceMotion: boolean
}

function FairyStringBand({ cfg, photos, selectedId, windRef, onSelect, reduceMotion }: StringBandProps) {
  const bandRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [developed, setDeveloped] = useState(false)

  useEffect(() => {
    const el = bandRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      setRevealed(true)
      setDeveloped(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (entry.isIntersecting) {
          setRevealed(true)
        }
      },
      { rootMargin: '60px 0px', threshold: 0.08 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!revealed) return
    if (reduceMotion) {
      setDeveloped(true)
      return
    }
    const id = window.setTimeout(() => setDeveloped(true), 240)
    return () => window.clearTimeout(id)
  }, [revealed, reduceMotion])

  const { scrollYProgress } = useScroll({
    target: bandRef,
    offset: ['start end', 'end start'],
  })
  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : cfg.parallaxRange,
  )

  const swingEls = useRef<(HTMLButtonElement | null)[]>([])
  const physRef = useRef<{ angle: number; vel: number; lastWindTs: number }[]>([])

  useEffect(() => {
    physRef.current = photos.map(() => ({ angle: 0, vel: 0, lastWindTs: 0 }))
  }, [photos])

  useEffect(() => {
    if (!inView || reduceMotion || selectedId !== null) return
    let raf = 0
    let last = 0

    const step = (now: number) => {
      if (document.hidden) {
        raf = requestAnimationFrame(step)
        return
      }
      tickPointer(now)
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016
      last = now
      const t = now / 1000
      const w = windRef.current
      const gyroTilt = pointer.source === 'gyro' ? pointer.sx * 4.5 : 0

      for (let i = 0; i < photos.length; i++) {
        const el = swingEls.current[i]
        const st = physRef.current[i]
        if (!el || !st) continue

        if (w.ts !== st.lastWindTs && Math.abs(w.vx) > 0.8) {
          const rect = el.getBoundingClientRect()
          const cx = rect.left + rect.width / 2
          const cy = rect.top + rect.height / 2
          const dist = Math.hypot(w.x - cx, w.y - cy)
          if (dist < 220) {
            const influence = 1 - dist / 220
            st.vel += Math.max(-48, Math.min(48, w.vx * 1.15)) * influence
          }
          st.lastWindTs = w.ts
        }

        const stiffness = 18
        const damping = 3.2
        const acc = -stiffness * st.angle - damping * st.vel
        st.vel += acc * dt
        st.angle += st.vel * dt
        st.angle = Math.max(-18, Math.min(18, st.angle))

        const base = photos[i].tilt
        const amp = 2.4 + ((i + cfg.id) % 3) * 0.65
        const freq = 1.25 + ((i * 3 + cfg.id) % 4) * 0.16
        const phase = i * 1.35 + cfg.id * 2.1
        const sway = Math.sin(t * freq + phase) * amp

        const totalDeg = base + sway + st.angle + gyroTilt
        el.style.transform = `rotate(${totalDeg.toFixed(2)}deg)`
      }

      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduceMotion, selectedId, photos, cfg.id, windRef])

  const count = photos.length
  const margin = count <= 3 ? 0.17 : count === 4 ? 0.14 : 0.11
  const positions = photos.map((_, i) =>
    count === 1 ? 0.5 : margin + (i / (count - 1)) * (1 - margin * 2),
  )

  const bulbCount = 15
  const bulbs = useMemo(
    () =>
      Array.from({ length: bulbCount }, (_, i) => {
        const t = 0.04 + (i / (bulbCount - 1)) * 0.92
        return { t, x: t * 1000, y: wireY(t, cfg.sag) }
      }),
    [cfg.sag],
  )

  const cardWidthClass =
    count <= 3
      ? 'w-[96px] sm:w-[144px]'
      : count === 4
        ? 'w-[138px] sm:w-[154px]'
        : 'w-[148px] lg:w-[168px]'

  return (
    <motion.div
      ref={bandRef}
      style={{ y: parallaxY, opacity: cfg.opacity }}
      className="relative w-full py-2 sm:py-4"
    >
      <div
        className="relative mx-auto w-full"
        style={{
          transform: cfg.scale !== 1 ? `scale(${cfg.scale})` : undefined,
          filter: cfg.depth === 'far' ? 'saturate(0.92)' : undefined,
        }}
      >
        {/* Sagging Fairy-Light Wire + Traveling Wave Warm Bulbs */}
        <div className="relative h-[78px] w-full sm:h-[98px] lg:h-[112px]">
          <svg
            viewBox="0 0 1000 120"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <filter id={`bulbGlow-${cfg.id}`} x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="5" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d={`M 0,14 Q 500,${cfg.sag} 1000,14`}
              fill="none"
              stroke="rgba(14, 31, 69, 0.58)"
              strokeWidth="2.4"
            />
            <path
              d={`M 0,14 Q 500,${cfg.sag} 1000,14`}
              fill="none"
              stroke="rgba(255, 209, 102, 0.52)"
              strokeWidth="1.1"
            />
            {bulbs.map((b, bi) => (
              <g
                key={bi}
                style={{
                  opacity: revealed ? 1 : 0,
                  transition: reduceMotion
                    ? undefined
                    : `opacity 0.35s ease-out ${(bi * 0.032).toFixed(3)}s`,
                }}
              >
                <circle
                  cx={b.x}
                  cy={b.y + 4}
                  r={cfg.depth === 'far' ? 4.2 : 5.5}
                  fill="#ffe082"
                  filter={`url(#bulbGlow-${cfg.id})`}
                  style={{
                    transformOrigin: `${b.x}px ${b.y + 4}px`,
                    animationName: reduceMotion ? 'none' : 'bauble-twinkle',
                    animationDuration: '2.1s',
                    animationTimingFunction: 'ease-in-out',
                    animationDelay: `${(bi * 0.14).toFixed(2)}s`,
                    animationIterationCount: 'infinite',
                    animationPlayState: inView && !reduceMotion ? 'running' : 'paused',
                  }}
                />
                <circle cx={b.x} cy={b.y + 4} r="2.2" fill="#fffdf0" />
              </g>
            ))}
          </svg>

          {/* Clipped Polaroids anchored along the wire curve */}
          {photos.map((photo, pi) => {
            const t = positions[pi]
            const topPct = (wireY(t, cfg.sag) / 120) * 100
            const isDetached = selectedId === photo.id
            const dropDelay = reduceMotion ? 0 : 0.14 + pi * 0.1

            return (
              <div
                key={photo.id}
                className="absolute -translate-x-1/2"
                style={{
                  left: `${(t * 100).toFixed(2)}%`,
                  top: `${topPct.toFixed(2)}%`,
                  zIndex: isDetached ? 0 : 10 + pi,
                }}
              >
                <motion.div
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -30, scale: 0.9 }}
                  animate={
                    revealed
                      ? { opacity: isDetached ? 0 : 1, y: 0, scale: isDetached ? 0.85 : 1 }
                      : { opacity: 0, y: -30, scale: 0.9 }
                  }
                  transition={{
                    type: 'spring',
                    stiffness: 260,
                    damping: 17,
                    delay: isDetached ? 0 : dropDelay,
                  }}
                >
                  <button
                    ref={(el) => {
                      swingEls.current[pi] = el
                    }}
                    type="button"
                    onClick={() => {
                      void requestGyroPermission()
                      onSelect(photo)
                    }}
                    style={{
                      transformOrigin: 'top center',
                      transform: `rotate(${photo.tilt}deg)`,
                      willChange: 'transform',
                      boxShadow: '0 14px 28px rgba(20, 50, 110, 0.34)',
                    }}
                    className={`group relative mt-1 block cursor-pointer rounded-[4px] bg-white p-1.5 pb-5 text-left transition-shadow hover:shadow-glass focus-visible:outline-white sm:p-2 sm:pb-6 ${cardWidthClass}`}
                    aria-label={`Xem lời nhắn mặt sau ảnh ${pi + 1}`}
                  >
                    <WoodenPin />

                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-navy/15">
                      <div
                        className="h-full w-full transition-[filter] duration-1000 ease-out"
                        style={{
                          filter: developed ? 'grayscale(0) contrast(1)' : 'grayscale(1) contrast(0.75) brightness(1.3)',
                          transitionDelay: `${(dropDelay + 0.15).toFixed(2)}s`,
                        }}
                      >
                        <PhotoArtwork
                          src={photo.src}
                          alt={photo.caption}
                          fallbackTheme={photo.fallbackTheme}
                        />
                      </div>
                      <span
                        className="pointer-events-none absolute inset-0 bg-snow transition-opacity duration-1000 ease-out"
                        style={{
                          opacity: developed ? 0 : 0.88,
                          transitionDelay: `${(dropDelay + 0.12).toFixed(2)}s`,
                        }}
                        aria-hidden="true"
                      />
                    </div>

                    <p
                      className="mt-1.5 whitespace-nowrap px-0.5 text-center font-script leading-[1.35] text-navy sm:mt-2"
                      style={{ fontSize: 'clamp(10.5px, 2.5vw, 19px)' }}
                    >
                      {photo.title}
                    </p>
                  </button>
                </motion.div>
              </div>
            )
          })}
        </div>

        <div className="h-[172px] sm:h-[240px] lg:h-[268px]" aria-hidden="true" />
      </div>
    </motion.div>
  )
}

/** Lightbox when a Polaroid opens: flies to center, zooms, and flips 3D to cream-paper back with caption. */
function PolaroidInspectModal({
  photo,
  onClose,
  autoDurationMs,
}: {
  photo: HangingPhoto
  onClose: () => void
  autoDurationMs: number | null
}) {
  const { reduceMotion } = useApp()
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    setFlipped(false)
    const id = window.setTimeout(() => setFlipped(true), reduceMotion ? 40 : 340)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('keydown', onKey)
    }
  }, [photo.id, reduceMotion, onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[85] flex flex-col items-center justify-center px-4 backdrop-blur-md"
      style={{ background: 'var(--navy-scrim)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption}
    >
      <motion.div
        className="relative w-[80vw] max-w-[330px] cursor-pointer select-none sm:max-w-[360px]"
        style={{ perspective: '1200px' }}
        initial={{ scale: 0.42, y: -36, opacity: 0, rotate: photo.tilt * 2 }}
        animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
        exit={{ scale: 0.42, y: -30, opacity: 0, rotate: photo.tilt }}
        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        onClick={(e) => {
          e.stopPropagation()
          setFlipped((f) => !f)
        }}
      >
        <motion.div
          className="preserve-3d relative aspect-[4/5.2] w-full"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: reduceMotion ? 0.15 : 0.78, ease: [0.32, 0.72, 0, 1] }}
        >
          {/* FRONT */}
          <div
            className="backface-hidden absolute inset-0 flex flex-col rounded-md bg-white p-3.5 pb-8 sm:p-4 sm:pb-10"
            style={{ boxShadow: 'var(--shadow)' }}
          >
            <div className="aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-navy/15">
              <PhotoArtwork
                src={photo.src}
                alt={photo.caption}
                fallbackTheme={photo.fallbackTheme}
              />
            </div>
            <p
              className="mt-2.5 whitespace-nowrap text-center font-script leading-[1.35] text-navy"
              style={{ fontSize: 'clamp(1.25rem, 4.8vw, 1.85rem)' }}
            >
              {photo.title}
            </p>
          </div>

          {/* BACK */}
          <div
            className="backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-md p-6 text-center sm:p-7"
            style={{
              transform: 'rotateY(180deg)',
              background: 'linear-gradient(145deg, var(--paper-top) 0%, var(--paper-bottom) 100%)',
              border: '1.5px solid var(--paper-border)',
              boxShadow: 'var(--shadow)',
            }}
          >
            <div
              className="pointer-events-none absolute inset-3 rounded"
              style={{ border: '1px solid var(--paper-accent)' }}
            />

            <div className="relative z-10 flex items-center justify-between text-xs text-teal">
              <span className="heading-eyebrow font-semibold tracking-[0.22em]">Noel 2026</span>
              <span aria-hidden="true">❄ 🎄</span>
            </div>

            <div className="relative z-10 my-auto px-2">
              <p className="font-hand text-2xl font-bold leading-relaxed text-navy sm:text-3xl">
                “{photo.caption}”
              </p>
            </div>

            <div
              className="relative z-10 pt-2.5 text-[11px] text-navy/70"
              style={{ borderTop: '1px solid var(--paper-accent)' }}
            >
              Chạm ảnh để lật mặt trước • Chạm ra ngoài để treo lại lên dây
            </div>

            {/* Subtle reading-time progress indicator during Auto-Tour */}
            {autoDurationMs !== null && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-navy/10"
                aria-hidden="true"
              >
                <motion.div
                  key={photo.id}
                  className="h-full origin-left bg-teal"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: Math.max(1, (autoDurationMs - 700) / 1000),
                    delay: 0.65,
                    ease: 'linear',
                  }}
                />
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}

export default function Scene2Polaroid({ onNext }: Props) {
  const { reduceMotion } = useApp()
  const [selected, setSelected] = useState<HangingPhoto | null>(null)
  const [autoOpenMs, setAutoOpenMs] = useState<number | null>(null)
  const [autoTour, setAutoTour] = useState(() => !reduceMotion)
  const [tourIdx, setTourIdx] = useState(0)
  const [tourDone, setTourDone] = useState(false)
  const [atBottom, setAtBottom] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)

  const bottomRef = useRef<HTMLDivElement>(null)
  const stringRefs = useRef<(HTMLDivElement | null)[]>([])
  const tourIdxRef = useRef(0)
  const lastStringRef = useRef(-1)
  const advancedRef = useRef(false)

  const goNext = useCallback(() => {
    if (advancedRef.current) return
    advancedRef.current = true
    onNext()
  }, [onNext])

  const pauseTour = useCallback(() => {
    setAutoTour(false)
    setAutoOpenMs(null)
  }, [])

  const handleManualSelect = useCallback((photo: HangingPhoto) => {
    setAutoTour(false)
    setAutoOpenMs(null)
    setSelected(photo)
  }, [])

  const handleModalClose = useCallback(() => {
    setAutoTour(false)
    setAutoOpenMs(null)
    setSelected(null)
  }, [])

  const [perString, setPerString] = useState(() => {
    if (typeof window === 'undefined') return 4
    return window.innerWidth < 640 ? 3 : window.innerWidth < 1024 ? 4 : 5
  })

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth
      setPerString(w < 640 ? 3 : w < 1024 ? 4 : 5)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // One-way latch: once user reaches bottom of Scene 2, start 10s auto-advance without resetting
  useEffect(() => {
    const el = bottomRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAtBottom(true)
          io.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Auto-advance to Scene 3 10s after reaching bottom (never resets on scrolling back up)
  useEffect(() => {
    if (!atBottom) return
    setCountdown((prev) => (prev === null ? 10 : prev))

    const id = window.setInterval(() => {
      if (document.hidden) return
      setCountdown((prev) => {
        if (prev === null) return 10
        if (prev <= 1) {
          window.clearInterval(id)
          goNext()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(id)
  }, [atBottom, goNext])

  // Shared wind tracker from mousemove / touch swipe
  const windRef = useRef({ x: -999, y: -999, vx: 0, ts: 0 })
  const lastPointerRef = useRef<{ x: number; t: number } | null>(null)

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const now = performance.now()
    const prev = lastPointerRef.current
    if (prev) {
      const dt = Math.max(8, now - prev.t)
      const vx = ((e.clientX - prev.x) / dt) * 16
      windRef.current = { x: e.clientX, y: e.clientY, vx, ts: now }
    }
    lastPointerRef.current = { x: e.clientX, t: now }
  }, [])

  // Distribute content.photos across 4 fairy-light strings (<= 20 DOM photos)
  const stringGroups = useMemo(() => {
    const all = content.photos
    const tilts = [-3.2, 2.5, -2.1, 3.1, -2.7, 2.2, -3.4, 2.8, -2.3, 3.0, -2.9, 2.4]
    return STRING_CONFIGS.map((cfg, si) => {
      const slice: HangingPhoto[] = []
      for (let k = 0; k < perString; k++) {
        const globalIdx = si * perString + k
        const photoIdx = globalIdx % all.length
        const item = all[photoIdx]
        slice.push({
          id: `s${si}-p${k}`,
          src: item.src,
          title: item.title,
          caption: item.caption,
          fallbackTheme: photoIdx,
          tilt: tilts[globalIdx % tilts.length],
        })
      }
      return { cfg, photos: slice }
    })
  }, [perString])

  // Ordered tour across all 12 unique photos with their string index
  const tourList = useMemo(() => {
    const seen = new Set<string>()
    const items: { photo: HangingPhoto; stringIdx: number }[] = []
    stringGroups.forEach((group, stringIdx) => {
      group.photos.forEach((photo) => {
        if (!seen.has(photo.src)) {
          seen.add(photo.src)
          items.push({ photo, stringIdx })
        }
      })
    })
    return items
  }, [stringGroups])

  // Pause auto-tour gracefully if user scrolls manually via wheel or touch
  useEffect(() => {
    if (!autoTour) return
    const onUserScroll = () => pauseTour()
    window.addEventListener('wheel', onUserScroll, { passive: true })
    window.addEventListener('touchmove', onUserScroll, { passive: true })
    return () => {
      window.removeEventListener('wheel', onUserScroll)
      window.removeEventListener('touchmove', onUserScroll)
    }
  }, [autoTour, pauseTour])

  // Automated Guided Polaroid Tour with natural reading time per caption
  useEffect(() => {
    if (!autoTour || tourDone || tourList.length === 0) return
    let cancelled = false

    const waitVisible = (ms: number) =>
      new Promise<void>((resolve) => {
        let elapsed = 0
        const step = 120
        const tick = () => {
          if (cancelled) return resolve()
          if (!document.hidden) elapsed += step
          if (elapsed >= ms) return resolve()
          window.setTimeout(tick, step)
        }
        window.setTimeout(tick, step)
      })

    const run = async () => {
      if (tourIdxRef.current === 0 && lastStringRef.current === -1) {
        await waitVisible(1400)
        if (cancelled) return
      }

      for (let i = tourIdxRef.current; i < tourList.length; i++) {
        if (cancelled) return
        const { photo, stringIdx } = tourList[i]
        setTourIdx(i)
        tourIdxRef.current = i

        if (stringIdx !== lastStringRef.current) {
          const prevStr = lastStringRef.current
          lastStringRef.current = stringIdx
          if (prevStr !== -1 || stringIdx > 0) {
            scrollToEl(stringRefs.current[stringIdx], -104)
            await waitVisible(1250)
            if (cancelled) return
          }
        }

        const openMs = calcReadDurationMs(photo.caption)
        setSelected(photo)
        setAutoOpenMs(openMs)
        await waitVisible(openMs)
        if (cancelled) return

        setSelected(null)
        setAutoOpenMs(null)
        tourIdxRef.current = i + 1
        setTourIdx(i + 1)

        await waitVisible(650)
        if (cancelled) return
      }

      setTourDone(true)
      setAutoTour(false)
      goNext()
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [autoTour, tourDone, tourList, goNext])

  return (
    <section
      onPointerMove={handlePointerMove}
      className="relative min-h-[100dvh] w-full overflow-x-clip"
      aria-label="Cảnh 2: Dây đèn treo ảnh Polaroid kỷ niệm"
    >
      {/* Shared Winter Night Blue Sky + Moon + Clouds + Stars + Cool/Warm Bokeh + Snow + Village */}
      <Background variant="sky" showVillage showSnow showBokeh fixed />

      {/* Fixed Festive Pine Garland at Top with matching blue sky fade backdrop */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-30 overflow-hidden"
        style={{
          background:
            'linear-gradient(to bottom, var(--sky-top) 30%, rgba(59, 98, 171, 0.7) 56%, rgba(59, 98, 171, 0) 100%)',
        }}
        aria-hidden="true"
      >
        <img
          src={content.assets.garlandTop}
          alt=""
          className="h-[78px] w-full object-cover object-top sm:h-[108px] lg:h-[126px]"
          style={{ filter: 'drop-shadow(0 10px 18px rgba(14, 31, 69, 0.36))' }}
        />
      </div>

      {/* Hanging Fairy-Light Strings + Handwritten Interlude Lines */}
      <div
        className="relative z-10 mx-auto w-full max-w-[1280px] pt-24 transition-[filter] duration-400 sm:pt-32 lg:pt-36"
        style={{ filter: selected ? 'brightness(0.45) blur(4px)' : undefined }}
      >
        <div className="mb-3 flex justify-center px-4">
          <p className="chip text-center text-xs sm:text-sm">
            {content.scene2.hint}
          </p>
        </div>

        {stringGroups.map(({ cfg, photos }, idx) => (
          <div
            key={cfg.id}
            ref={(el) => {
              stringRefs.current[idx] = el
            }}
            className="w-full"
          >
            <FairyStringBand
              cfg={cfg}
              photos={photos}
              selectedId={selected?.id ?? null}
              windRef={windRef}
              onSelect={handleManualSelect}
              reduceMotion={reduceMotion}
            />

            {idx < content.scene2.interludes.length && (
              <motion.div
                className="mx-auto my-4 flex max-w-2xl justify-center px-4 sm:my-7"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.75, ease: 'easeOut' }}
              >
                <p
                  className={`glass-dark rounded-glass px-6 py-3 text-center leading-relaxed text-white sm:px-8 sm:py-3.5 ${
                    idx === 0 ? 'font-script' : 'font-hand font-bold'
                  }`}
                  style={{
                    fontSize:
                      idx === 0
                        ? 'clamp(1.5rem, 5vw, 2.6rem)'
                        : 'clamp(1.3rem, 3.6vw, 2.05rem)',
                    textWrap: 'balance',
                  }}
                >
                  {content.scene2.interludes[idx]}
                </p>
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom Area with Slightly Desaturated Reindeer & Primary --teal Next Pill Button (→ Scene 3) */}
      <div
        ref={bottomRef}
        className="relative z-20 mx-auto flex min-h-[168px] w-full max-w-[960px] flex-col items-center justify-end gap-2 px-4 pb-[calc(max(1.25rem,var(--safe-bottom))+16px)] pt-10 sm:min-h-[204px] sm:pt-14"
      >
        <img
          src={content.assets.reindeer}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 w-24 opacity-95 sm:bottom-3 sm:left-4 sm:w-36 lg:w-44"
          style={{
            filter: 'saturate(0.72) brightness(0.96) drop-shadow(0 6px 14px rgba(14, 31, 69, 0.3))',
          }}
        />
        <img
          src={content.assets.reindeer}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-24 -scale-x-100 opacity-95 sm:bottom-3 sm:right-4 sm:w-36 lg:w-44"
          style={{
            filter: 'saturate(0.72) brightness(0.96) drop-shadow(0 6px 14px rgba(14, 31, 69, 0.3))',
          }}
        />

        <button
          type="button"
          onClick={goNext}
          className="btn-teal relative z-10 min-w-[84px]"
          aria-label={content.scene2.nextAriaLabel}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        </button>

        {countdown !== null && countdown > 0 && (
          <p className="chip relative z-10 py-1 text-[11px] tabular" aria-live="polite">
            Tự chuyển sang cảnh tiếp theo sau {countdown}s
          </p>
        )}
      </div>

      {/* Subtle Auto-Tour Pause / Resume pill (bottom-left, hides once all 12 photos shown) */}
      {!tourDone && (
        <button
          type="button"
          onClick={() => {
            if (autoTour) {
              pauseTour()
            } else {
              setSelected(null)
              setAutoTour(true)
            }
          }}
          style={{
            left: 'max(0.75rem, var(--safe-left))',
            bottom: 'max(0.75rem, var(--safe-bottom))',
          }}
          className="chip fixed z-40 min-h-[44px] cursor-pointer px-4 py-2 text-xs font-medium text-white shadow-glass transition-transform hover:scale-[1.03] active:scale-95"
          aria-pressed={autoTour}
          aria-label={autoTour ? 'Tạm dừng tự động mở ảnh' : 'Tiếp tục tự động mở ảnh'}
        >
          <span aria-hidden="true">{autoTour ? '⏸' : '▶'}</span>
          <span className="tabular">
            {autoTour
              ? `Đang tự mở ảnh (${Math.min(tourIdx + 1, tourList.length)}/${tourList.length})`
              : `Tự xem tiếp (${Math.min(tourIdx + 1, tourList.length)}/${tourList.length})`}
          </span>
        </button>
      )}

      {/* Detached & 3D-Flipped Polaroid Lightbox */}
      <AnimatePresence>
        {selected && (
          <PolaroidInspectModal
            photo={selected}
            onClose={handleModalClose}
            autoDurationMs={autoOpenMs}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
