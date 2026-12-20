import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { pointer, requestGyroPermission, tickPointer } from '../../lib/pointer'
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

/** 2-layer slow warm golden bokeh + gentle drifting snow for Scene 2. */
function WarmBokehAndSnow({ reduceMotion }: { reduceMotion: boolean }) {
  const farBokeh = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        id: i,
        left: `${5 + ((i * 31) % 90)}%`,
        top: `${6 + ((i * 23) % 86)}%`,
        size: 38 + (i % 4) * 24,
        dur: 14 + (i % 5) * 3,
        delay: (i % 5) * -2.2,
      })),
    [],
  )
  const nearBokeh = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        id: i,
        left: `${8 + ((i * 43) % 86)}%`,
        top: `${10 + ((i * 37) % 82)}%`,
        size: 16 + (i % 4) * 12,
        dur: 9 + (i % 4) * 2.5,
        delay: (i % 6) * -1.7,
      })),
    [],
  )
  const flakes = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        id: i,
        left: `${(i * 39) % 100}%`,
        size: 2.5 + (i % 4) * 1.2,
        dur: 8 + (i % 5) * 2.4,
        delay: (i % 7) * -1.5,
      })),
    [],
  )

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Layer 1: Far soft golden bokeh */}
      {farBokeh.map((b) => (
        <motion.span
          key={`fb-${b.id}`}
          className="absolute rounded-full blur-2xl"
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size,
            background: 'radial-gradient(circle, rgba(255, 212, 118, 0.24), transparent 72%)',
          }}
          animate={reduceMotion ? undefined : { y: [-14, 18, -14], opacity: [0.35, 0.72, 0.35] }}
          transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut', delay: b.delay }}
        />
      ))}
      {/* Layer 2: Near crisp warm bokeh */}
      {nearBokeh.map((b) => (
        <motion.span
          key={`nb-${b.id}`}
          className="absolute rounded-full blur-md"
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size,
            background: 'radial-gradient(circle, rgba(255, 232, 155, 0.36), transparent 70%)',
          }}
          animate={reduceMotion ? undefined : { y: [12, -16, 12], opacity: [0.3, 0.78, 0.3] }}
          transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut', delay: b.delay }}
        />
      ))}
      {/* Light drifting snow */}
      {!reduceMotion &&
        flakes.map((f) => (
          <motion.span
            key={`s2f-${f.id}`}
            className="absolute -top-3 rounded-full bg-white/75"
            style={{ left: f.left, width: f.size, height: f.size }}
            animate={{ y: ['0vh', '104dvh'], x: [0, 12, -10, 6], opacity: [0, 0.78, 0.78, 0] }}
            transition={{ duration: f.dur, repeat: Infinity, ease: 'linear', delay: f.delay }}
          />
        ))}
    </div>
  )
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

  // Track viewport visibility: reveal once on first entry, pause animations whenever outside viewport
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

  // Trigger Polaroid "developing" transition right after drop-in starts
  useEffect(() => {
    if (!revealed) return
    if (reduceMotion) {
      setDeveloped(true)
      return
    }
    const id = window.setTimeout(() => setDeveloped(true), 240)
    return () => window.clearTimeout(id)
  }, [revealed, reduceMotion])

  // Subtle depth-based scroll parallax
  const { scrollYProgress } = useScroll({
    target: bandRef,
    offset: ['start end', 'end start'],
  })
  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : cfg.parallaxRange,
  )

  // Pendulum + Wind + Gyroscope RAF loop (only active when this string is in viewport!)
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

        // Apply directional wind gust impulse if pointer/swipe moved near this polaroid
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

        // Spring-damped pendulum restoration for wind displacement
        const stiffness = 18
        const damping = 3.2
        const acc = -stiffness * st.angle - damping * st.vel
        st.vel += acc * dt
        st.angle += st.vel * dt
        st.angle = Math.max(-18, Math.min(18, st.angle))

        // Base natural pendulum sway (±2.4° to ±3.8°, unique phase per photo)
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

  // Evenly spaced horizontal attachment points along the sagging wire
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

  // Card dimensions scale cleanly with depth & viewport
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
            {/* Dark warm wire */}
            <path
              d={`M 0,14 Q 500,${cfg.sag} 1000,14`}
              fill="none"
              stroke="rgba(45, 16, 28, 0.72)"
              strokeWidth="2.4"
            />
            {/* Delicate golden copper highlight wire */}
            <path
              d={`M 0,14 Q 500,${cfg.sag} 1000,14`}
              fill="none"
              stroke="rgba(255, 214, 128, 0.45)"
              strokeWidth="1.1"
            />
            {/* Warm golden fairy bulbs lighting up left-to-right then twinkling in a wave */}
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

          {/* Clipped Polaroids anchored directly along the wire curve */}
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
                    }}
                    className={`group relative mt-1 block cursor-pointer rounded-[4px] bg-[#fffdf8] p-1.5 pb-5 text-left shadow-[0_14px_28px_rgba(24,2,14,0.52)] transition-shadow hover:shadow-[0_16px_34px_rgba(255,214,120,0.42)] focus-visible:outline-gold sm:p-2 sm:pb-6 ${cardWidthClass}`}
                    aria-label={`Xem lời nhắn mặt sau ảnh ${pi + 1}`}
                  >
                    <WoodenPin />

                    {/* 4:5 Photo frame with Polaroid "developing" veil (white monochrome -> rich color ~1s) */}
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#240918]">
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
                      {/* White developing haze fades out cleanly via opacity */}
                      <span
                        className="pointer-events-none absolute inset-0 bg-[#fff8ee] transition-opacity duration-1000 ease-out"
                        style={{
                          opacity: developed ? 0 : 0.88,
                          transitionDelay: `${(dropDelay + 0.12).toFixed(2)}s`,
                        }}
                        aria-hidden="true"
                      />
                    </div>

                    <p
                      className="mt-1.5 whitespace-nowrap px-0.5 text-center font-script leading-[1.35] text-[#7a1044] sm:mt-2"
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

        {/* Vertical spacing reserve below the wire for hanging 4:5 polaroid height */}
        <div className="h-[172px] sm:h-[240px] lg:h-[268px]" aria-hidden="true" />
      </div>
    </motion.div>
  )
}

/** Lightbox when tapping a Polaroid: flies to center, zooms, and flips 3D to cream-paper back with caption. */
function PolaroidInspectModal({ photo, onClose }: { photo: HangingPhoto; onClose: () => void }) {
  const { reduceMotion } = useApp()
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => setFlipped(true), reduceMotion ? 40 : 340)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('keydown', onKey)
    }
  }, [reduceMotion, onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[85] flex flex-col items-center justify-center bg-[#18020d]/78 px-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption}
    >
      {/* 3D Flipping Polaroid */}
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
          {/* FRONT: Crisp enlarged 4:5 Polaroid photo */}
          <div className="backface-hidden absolute inset-0 flex flex-col rounded-md bg-[#fffdf8] p-3.5 pb-8 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-4 sm:pb-10">
            <div className="aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#240918]">
              <PhotoArtwork
                src={photo.src}
                alt={photo.caption}
                fallbackTheme={photo.fallbackTheme}
              />
            </div>
            <p
              className="mt-2.5 whitespace-nowrap text-center font-script leading-[1.35] text-[#8e1050]"
              style={{ fontSize: 'clamp(1.25rem, 4.8vw, 1.85rem)' }}
            >
              {photo.title}
            </p>
          </div>

          {/* BACK: Warm cream paper with handwritten caption */}
          <div
            className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-md border border-[#d6b370]/65 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-7"
            style={{
              transform: 'rotateY(180deg)',
              background: 'linear-gradient(145deg, #fffdf7 0%, #f8ecd3 100%)',
            }}
          >
            {/* Inner delicate vintage border */}
            <div className="pointer-events-none absolute inset-3 rounded border border-[#d4a84f]/40" />

            <div className="relative z-10 flex items-center justify-between text-xs text-[#9f5c35]/80">
              <span className="font-mono tracking-wider">Noel 2026</span>
              <span aria-hidden="true">❄ 🎄</span>
            </div>

            <div className="relative z-10 my-auto px-2">
              <p className="font-hand text-2xl font-bold leading-relaxed text-[#4b2528] sm:text-3xl">
                “{photo.caption}”
              </p>
            </div>

            <div className="relative z-10 border-t border-[#d4a84f]/35 pt-2.5 text-[11px] text-[#8d5248]/80">
              Chạm ảnh để lật mặt trước • Chạm ra ngoài để treo lại lên dây
            </div>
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

  return (
    <section
      onPointerMove={handlePointerMove}
      className="relative min-h-[100dvh] w-full overflow-x-clip"
      style={{
        background: 'linear-gradient(180deg, #8e1050 0%, #6b0d40 52%, #4a0a30 100%)',
      }}
      aria-label="Cảnh 2: Dây đèn treo ảnh Polaroid kỷ niệm"
    >
      {/* 2 layers of slow warm golden bokeh + gentle snow */}
      <WarmBokehAndSnow reduceMotion={reduceMotion} />

      {/* Fixed Festive Pine Garland at Top with soft matching top fade backdrop */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-30 overflow-hidden"
        style={{
          background: 'linear-gradient(to bottom, #8e1050 32%, rgba(142, 16, 80, 0.72) 56%, rgba(142, 16, 80, 0) 100%)',
        }}
        aria-hidden="true"
      >
        <img
          src={content.assets.garlandTop}
          alt=""
          className="h-[78px] w-full object-cover object-top drop-shadow-[0_10px_18px_rgba(25,2,15,0.55)] sm:h-[108px] lg:h-[126px]"
        />
      </div>

      {/* Hanging Fairy-Light Strings + Handwritten Interlude Lines */}
      <div
        className="relative z-10 mx-auto w-full max-w-[1280px] pt-24 transition-[filter] duration-400 sm:pt-32 lg:pt-36"
        style={{ filter: selected ? 'brightness(0.45) blur(4px)' : undefined }}
      >
        <p className="mb-2 px-4 text-center text-xs text-[#ffe7b8]/80 sm:text-sm">
          {content.scene2.hint}
        </p>

        {stringGroups.map(({ cfg, photos }, idx) => (
          <div key={cfg.id} className="w-full">
            <FairyStringBand
              cfg={cfg}
              photos={photos}
              selectedId={selected?.id ?? null}
              windRef={windRef}
              onSelect={setSelected}
              reduceMotion={reduceMotion}
            />

            {/* Handwritten script line gently fading in between strings */}
            {idx < content.scene2.interludes.length && (
              <motion.p
                className={`mx-auto my-4 max-w-2xl px-5 text-center leading-relaxed text-[#ffe7b3] drop-shadow-[0_2px_12px_rgba(40,4,22,0.7)] sm:my-7 ${
                  idx === 0 ? 'font-script' : 'font-hand font-bold'
                }`}
                style={{
                  fontSize:
                    idx === 0
                      ? 'clamp(1.55rem, 5.2vw, 2.75rem)'
                      : 'clamp(1.35rem, 3.8vw, 2.15rem)',
                  textWrap: 'balance',
                }}
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.75, ease: 'easeOut' }}
              >
                {content.scene2.interludes[idx]}
              </motion.p>
            )}
          </div>
        ))}
      </div>

      {/* Bottom Area with Golden Reindeer & Next Pill Button (→ Scene 3) */}
      <div className="relative z-20 mx-auto flex min-h-[150px] w-full max-w-[960px] items-end justify-center px-4 pb-[calc(max(1.25rem,var(--safe-bottom))+16px)] pt-10 sm:min-h-[190px] sm:pt-14">
        <img
          src={content.assets.reindeer}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 w-24 opacity-95 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] sm:bottom-3 sm:left-4 sm:w-36 lg:w-44"
        />
        <img
          src={content.assets.reindeer}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-24 -scale-x-100 opacity-95 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] sm:bottom-3 sm:right-4 sm:w-36 lg:w-44"
        />

        <button
          type="button"
          onClick={onNext}
          className="btn-next-pill relative z-10 mb-3"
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
      </div>

      {/* Detached & 3D-Flipped Polaroid Lightbox */}
      <AnimatePresence>
        {selected && <PolaroidInspectModal photo={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </section>
  )
}
