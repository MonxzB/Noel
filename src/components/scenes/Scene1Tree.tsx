import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import ChristmasCard3D from './ChristmasCard3D'

interface Props {
  active: boolean
  onNext: () => void
}

// 4-loop conical helix path climbing from bottom boughs (y=542) to apex tip (y=32) in 400x600 (2:3) space matching cay_thong.png
const HELIX_PATH =
  'M 48 536 C 142 562, 356 540, 348 492 C 340 446, 68 462, 80 416 C 92 372, 324 388, 314 342 C 304 298, 106 314, 118 268 C 130 226, 286 240, 274 198 C 262 158, 142 172, 152 134 C 162 98, 246 112, 232 76 C 222 52, 206 42, 200 32'

const FAIRY_DOTS = [
  { x: 84, y: 534, d: 0.1 },
  { x: 180, y: 548, d: 0.6 },
  { x: 286, y: 536, d: 1.1 },
  { x: 336, y: 494, d: 0.4 },
  { x: 234, y: 456, d: 1.5 },
  { x: 122, y: 444, d: 0.8 },
  { x: 96, y: 404, d: 1.7 },
  { x: 204, y: 378, d: 0.3 },
  { x: 298, y: 356, d: 1.2 },
  { x: 248, y: 308, d: 0.7 },
  { x: 138, y: 294, d: 1.6 },
  { x: 134, y: 252, d: 0.2 },
  { x: 240, y: 230, d: 1.0 },
  { x: 264, y: 192, d: 1.4 },
  { x: 164, y: 162, d: 0.5 },
  { x: 164, y: 124, d: 1.3 },
  { x: 222, y: 92, d: 0.9 },
]

// 8 gift boxes arranged in front of the tree trunk/base
const GIFT_LAYOUT = [
  { left: '9%', bottom: '3%', size: 54, assetIdx: 0, rot: -5, z: 1 },
  { left: '20%', bottom: '0%', size: 64, assetIdx: 1, rot: 3, z: 3 },
  { left: '32%', bottom: '2%', size: 50, assetIdx: 2, rot: -3, z: 2 },
  { left: '43%', bottom: '-1%', size: 60, assetIdx: 0, rot: 2, z: 4 },
  { left: '55%', bottom: '1%', size: 52, assetIdx: 2, rot: -4, z: 3 },
  { left: '66%', bottom: '-1%', size: 66, assetIdx: 1, rot: 4, z: 4 },
  { left: '78%', bottom: '2%', size: 54, assetIdx: 0, rot: -2, z: 2 },
  { left: '88%', bottom: '5%', size: 46, assetIdx: 2, rot: 6, z: 1 },
]

/** Light drifting snow + warm bokeh for Scene 1 crimson backdrop. */
function CrimsonBackdropParticles({ reduceMotion }: { reduceMotion: boolean }) {
  const bokeh = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        top: `${8 + ((i * 29) % 82)}%`,
        size: 16 + (i % 5) * 14,
        dur: 9 + (i % 6) * 2.5,
        delay: (i % 5) * -1.8,
        warm: i % 2 === 0,
      })),
    [],
  )
  const flakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 41) % 100}%`,
        size: 2.5 + (i % 4) * 1.4,
        dur: 7 + (i % 5) * 2.2,
        delay: (i % 7) * -1.4,
      })),
    [],
  )

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {bokeh.map((b) => (
        <motion.span
          key={`bk-${b.id}`}
          className="absolute rounded-full blur-md"
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size,
            background: b.warm ? 'rgba(255, 215, 130, 0.22)' : 'rgba(255, 160, 195, 0.16)',
          }}
          animate={reduceMotion ? undefined : { y: [-12, 16, -12], opacity: [0.25, 0.65, 0.25] }}
          transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut', delay: b.delay }}
        />
      ))}
      {!reduceMotion &&
        flakes.map((f) => (
          <motion.span
            key={`fl-${f.id}`}
            className="absolute -top-3 rounded-full bg-white/80"
            style={{ left: f.left, width: f.size, height: f.size }}
            animate={{ y: ['0vh', '104dvh'], x: [0, 14, -10, 8], opacity: [0, 0.85, 0.85, 0] }}
            transition={{ duration: f.dur, repeat: Infinity, ease: 'linear', delay: f.delay }}
          />
        ))}
    </div>
  )
}

/** Clean placeholder silhouette shown ONLY when public/assets/tree.png has not been added yet. */
function TreePlaceholder({ lit }: { lit: boolean }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 420 600"
        preserveAspectRatio="xMidYMax meet"
        className="h-full w-full"
        fill="none"
        role="img"
        aria-label="Placeholder cây thông — thêm ảnh thật tại public/assets/tree.png"
      >
        <defs>
          <linearGradient id="phTree" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lit ? '#1c6b43' : '#0b2418'} />
            <stop offset="100%" stopColor={lit ? '#0d3e26' : '#06150e'} />
          </linearGradient>
        </defs>
        <rect x="190" y="510" width="40" height="72" rx="6" fill={lit ? '#5c2d14' : '#241108'} />
        <path
          d="M210 46 L372 522 Q210 546 48 522 Z"
          fill="url(#phTree)"
          fillOpacity={lit ? 0.88 : 0.72}
          stroke={lit ? 'rgba(255,226,130,0.45)' : 'rgba(255,255,255,0.16)'}
          strokeWidth="2"
          strokeDasharray="8 6"
        />
      </svg>
      {lit && (
        <div className="pointer-events-none absolute inset-x-4 top-[68%] flex justify-center">
          <span className="rounded-full border border-gold/45 bg-black/55 px-3 py-1 text-center font-mono text-[10px] text-[#ffe8a3] backdrop-blur-sm sm:text-xs">
            Thêm ảnh cây thật: public/assets/tree.png
          </span>
        </div>
      )}
    </div>
  )
}

export default function Scene1Tree({ active, onNext }: Props) {
  const { reduceMotion, tier } = useApp()
  const [treeMissing, setTreeMissing] = useState(false)

  // Choreography timeline flags (exact seconds from video spec)
  const [revealProgress, setRevealProgress] = useState(0) // 0..1 during 0.0–3.5s
  const [headPoint, setHeadPoint] = useState<{ x: number; y: number }>({ x: 48, y: 536 })
  const [showStar, setShowStar] = useState(false) // 1.7–4.0s
  const [showGifts, setShowGifts] = useState(false) // 5.0–6.0s
  const [showScript, setShowScript] = useState(false) // 6.0–8.6s
  const [showTreeCard, setShowTreeCard] = useState(false) // 8.8s
  const [cardModal, setCardModal] = useState<'none' | 'closed' | 'open'>('none') // 9.3–10.5s
  const [rippleOn, setRippleOn] = useState(false)
  const [transitioningOut, setTransitioningOut] = useState(false)

  const helixPathRef = useRef<SVGPathElement | null>(null)
  const rafRef = useRef(0)
  const closeTimersRef = useRef<number[]>([])

  // Main choreography timeline (seconds from entering Scene 1):
  // 0s dark tree -> 0–3.5s spiral lights up tree + dolly-out -> 1.7–4s star blooms ->
  // 5–6s gifts pop -> 6–8.6s neon gold Merry Christmas -> 8.8s red card pops ->
  // 9.3–10.2s zoom into card -> 10.5s 3D book flip open
  useEffect(() => {
    if (!active) return

    if (reduceMotion) {
      setRevealProgress(1)
      setHeadPoint({ x: 200, y: 32 })
      setShowStar(true)
      setShowGifts(true)
      setShowScript(true)
      setShowTreeCard(true)
      const id = window.setTimeout(() => setCardModal('open'), 600)
      return () => window.clearTimeout(id)
    }

    const startTime = performance.now()
    const revealDuration = 3500

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / revealDuration)
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      setRevealProgress(eased)

      const pathEl = helixPathRef.current
      if (pathEl) {
        const len = pathEl.getTotalLength()
        const pt = pathEl.getPointAtLength(eased * len)
        setHeadPoint({ x: pt.x, y: pt.y })
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick)
      }
    }
    rafRef.current = requestAnimationFrame(tick)

    const timers: number[] = []
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))

    at(1700, () => setShowStar(true))
    at(5000, () => setShowGifts(true))
    at(6000, () => setShowScript(true))
    at(8800, () => setShowTreeCard(true))
    at(9300, () => {
      if (tier === 'high' || tier === 'mid') {
        setRippleOn(true)
        timers.push(window.setTimeout(() => setRippleOn(false), 400))
      }
      setCardModal('closed')
    })
    at(10500, () => {
      setCardModal('open')
    })

    return () => {
      cancelAnimationFrame(rafRef.current)
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [active, reduceMotion, tier])

  // Clean up any close/auto-advance timers on unmount
  useEffect(() => {
    return () => {
      closeTimersRef.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  // Close card -> card flies back to tree (0.6s) -> wait 0.8s -> auto-crossfade to Scene 2
  const closeCard = () => {
    if (cardModal === 'none' || transitioningOut) return
    setTransitioningOut(true)
    setCardModal('closed')
    const t1 = window.setTimeout(() => {
      setCardModal('none')
      const t2 = window.setTimeout(() => {
        onNext()
      }, reduceMotion ? 250 : 800)
      closeTimersRef.current.push(t2)
    }, reduceMotion ? 120 : 600)
    closeTimersRef.current.push(t1)
  }

  const isZoomed = cardModal !== 'none'
  const cardVisibleOnTree = showTreeCard && cardModal === 'none'

  // Camera dolly-out: 1.18 -> 1.0 & blur 4px -> 0px during 0..3.5s (origin at bottom)
  const dollyScale = 1 + (1 - revealProgress) * 0.18
  const dollyBlur = (1 - revealProgress) * 4

  // Soft-edge bottom-to-top mask (~12% feathered edge height) synced directly to helix head Y
  const maskStyle = useMemo(() => {
    if (revealProgress >= 0.999) return undefined
    if (revealProgress <= 0.001) {
      return {
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 100%, #000 100%)',
        maskImage: 'linear-gradient(to bottom, transparent 100%, #000 100%)',
      }
    }
    const headPct = (headPoint.y / 600) * 100
    const topStop = Math.max(0, headPct - 10)
    const botStop = Math.min(100, headPct + 2)
    const grad = `linear-gradient(to bottom, transparent ${topStop.toFixed(1)}%, #000 ${botStop.toFixed(1)}%)`
    return { WebkitMaskImage: grad, maskImage: grad }
  }, [revealProgress, headPoint.y])

  return (
    <section
      className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden select-none"
      style={{
        background: 'radial-gradient(circle at 50% 48%, #d4144f 0%, #9b0e3c 44%, #5a0a2a 100%)',
      }}
      aria-label="Cảnh 1: Cây thông và thiệp Giáng sinh"
    >
      {/* Optional brief SVG turbulence ripple filter */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="cardRippleFilter">
            <feTurbulence type="fractalNoise" baseFrequency="0.025 0.04" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="9" />
          </filter>
        </defs>
      </svg>

      {/* Ambient bokeh + gentle snow */}
      <CrimsonBackdropParticles reduceMotion={reduceMotion} />

      {/* 4 CORNER DECORATIONS */}
      <img
        src={content.assets.cornerBranch}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 -top-2 z-20 w-28 origin-top-left sm:w-40 lg:w-48"
        style={{ animation: reduceMotion ? undefined : 'corner-sway 5.4s ease-in-out infinite' }}
      />
      <div className="pointer-events-none absolute -right-2 -top-2 z-20 w-28 -scale-x-100 sm:w-40 lg:w-48">
        <img
          src={content.assets.cornerBranch}
          alt=""
          aria-hidden="true"
          className="h-auto w-full origin-top-left"
          style={{ animation: reduceMotion ? undefined : 'corner-sway 5.8s ease-in-out infinite' }}
        />
      </div>
      <img
        src={content.assets.reindeer}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-1 z-20 w-24 opacity-95 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] sm:bottom-3 sm:left-4 sm:w-36 lg:w-44"
      />
      <img
        src={content.assets.reindeer}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 right-1 z-20 w-24 -scale-x-100 opacity-95 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] sm:bottom-3 sm:right-4 sm:w-36 lg:w-44"
      />

      {/* CAMERA STAGE (zooms ~2.2x into card when card opens) */}
      <motion.div
        className="relative z-10 flex h-full w-full items-center justify-center px-3"
        style={{
          transformOrigin: '50% 54%',
          filter: rippleOn ? 'url(#cardRippleFilter)' : undefined,
        }}
        animate={{
          scale: isZoomed ? 2.2 : 1,
          filter: isZoomed
            ? 'brightness(0.45) blur(4px)'
            : rippleOn
              ? 'url(#cardRippleFilter)'
              : 'brightness(1) blur(0px)',
        }}
        transition={{ duration: reduceMotion ? 0.2 : 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* TREE CONTAINER — exact 2:3 ratio matching cay_thong.png on every viewport (never letterboxed) */}
        <div
          className="relative aspect-[2/3]"
          style={{ width: 'min(92vw, calc(80dvh * 2 / 3), 560px)' }}
        >
          {/* Soft elliptical golden glow pool underneath the tree & gifts */}
          <motion.div
            className="pointer-events-none absolute bottom-[1%] left-1/2 h-14 w-[92%] -translate-x-1/2 rounded-full blur-xl sm:h-16"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 215, 110, 0.58) 0%, rgba(255, 140, 100, 0.24) 55%, transparent 78%)',
            }}
            animate={{ opacity: showGifts ? 1 : 0.3 }}
            transition={{ duration: 0.7 }}
          />

          {/* Dolly-out wrapper (origin at bottom: scale 1.18 -> 1, blur 4px -> 0) */}
          <div
            className="relative h-full w-full origin-bottom will-change-transform"
            style={{
              transform: `scale(${dollyScale.toFixed(4)})`,
              filter: dollyBlur > 0.04 ? `blur(${dollyBlur.toFixed(2)}px)` : undefined,
            }}
          >
            {/* LAYER 1 (Bottom): Darkened / desaturated / slightly blurred tree.png */}
            <div
              className="absolute inset-0"
              style={{ filter: 'brightness(0.22) saturate(0.3) blur(1.5px)' }}
            >
              {treeMissing ? (
                <TreePlaceholder lit={false} />
              ) : (
                <img
                  src={content.assets.tree}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  onError={() => setTreeMissing(true)}
                  className="h-full w-full select-none object-contain object-bottom"
                />
              )}
            </div>

            {/* LAYER 2 (Top): Full-color tree.png with soft-edge ~12% bottom-to-top mask */}
            <div className="absolute inset-0" style={maskStyle}>
              {treeMissing ? (
                <TreePlaceholder lit={true} />
              ) : (
                <img
                  src={content.assets.tree}
                  alt="Cây thông Giáng sinh phủ tuyết"
                  draggable={false}
                  onError={() => setTreeMissing(true)}
                  className="h-full w-full select-none object-contain object-bottom"
                />
              )}
            </div>

            {/* SPIRAL HELIX LIGHT RIBBON (3.5–4 turns, multi-layer glow, fading tail, bright leading head) */}
            <svg
              viewBox="0 0 400 600"
              preserveAspectRatio="xMidYMax meet"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <filter id="helixOuterGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="10" result="b1" />
                  <feGaussianBlur stdDeviation="4" in="SourceGraphic" result="b2" />
                  <feMerge>
                    <feMergeNode in="b1" />
                    <feMergeNode in="b2" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="helixSoftGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <linearGradient id="helixGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#ffd166" stopOpacity="0.35" />
                  <stop offset="55%" stopColor="#ffea99" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                </linearGradient>
                <radialGradient id="headSpark" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="30%" stopColor="#fff3b0" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="#ffd166" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Persistent golden fairy-light strand revealed as the helix climbs */}
              <path
                ref={helixPathRef}
                d={HELIX_PATH}
                fill="none"
                stroke="url(#helixGrad)"
                strokeWidth={revealProgress < 1 ? 5.5 : 2.6}
                strokeLinecap="round"
                pathLength={1000}
                strokeDasharray="1000"
                strokeDashoffset={1000 * (1 - revealProgress)}
                opacity={revealProgress < 1 ? 0.88 : 0.42}
                filter="url(#helixSoftGlow)"
              />

              {/* Multi-layer luminous comet tail while climbing */}
              {revealProgress > 0.005 && revealProgress < 0.995 && (
                <>
                  <path
                    d={HELIX_PATH}
                    fill="none"
                    stroke="#ffd166"
                    strokeWidth="12"
                    strokeLinecap="round"
                    pathLength={1000}
                    strokeDasharray="170 1000"
                    strokeDashoffset={170 - revealProgress * 1000}
                    opacity="0.5"
                    filter="url(#helixOuterGlow)"
                  />
                  <path
                    d={HELIX_PATH}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    pathLength={1000}
                    strokeDasharray="95 1000"
                    strokeDashoffset={95 - revealProgress * 1000}
                    filter="url(#helixOuterGlow)"
                  />
                  {/* Bright leading sparkle point at exact helix head */}
                  <circle cx={headPoint.x} cy={headPoint.y} r="22" fill="url(#headSpark)" />
                  <circle cx={headPoint.x} cy={headPoint.y} r="6" fill="#ffffff" />
                </>
              )}

              {/* Twinkling golden dots remaining along the light garland */}
              {revealProgress > 0.15 &&
                FAIRY_DOTS.map((pt, i) => {
                  if (pt.y < headPoint.y && revealProgress < 0.99) return null
                  return (
                    <circle
                      key={i}
                      cx={pt.x}
                      cy={pt.y}
                      r={showStar ? 4 : 3}
                      fill="#fff7c8"
                      filter="url(#helixSoftGlow)"
                      style={{
                        transformOrigin: `${pt.x}px ${pt.y}px`,
                        animation: reduceMotion
                          ? undefined
                          : `bauble-twinkle ${(1.5 + (i % 4) * 0.45).toFixed(2)}s ease-in-out ${pt.d}s infinite`,
                      }}
                    />
                  )
                })}
            </svg>

            {/* 8-POINTED GOLDEN STAR (1.7s -> 4.0s bloom + rays, then gentle pulse) */}
            <div className="pointer-events-none absolute left-1/2 top-[-1%] z-20 h-16 w-16 -translate-x-1/2 sm:h-20 sm:w-20">
              <AnimatePresence>
                {showStar && (
                  <motion.div
                    className="relative h-full w-full"
                    initial={{ scale: 0, rotate: -45, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ duration: reduceMotion ? 0.15 : 2.1, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div
                      className="absolute -inset-8 rounded-full opacity-80"
                      style={{
                        background:
                          'repeating-conic-gradient(from 0deg, rgba(255, 236, 160, 0.62) 0deg 5deg, transparent 5deg 45deg)',
                        WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 70%)',
                        maskImage: 'radial-gradient(circle, #000 12%, transparent 70%)',
                      }}
                    />
                    <img
                      src={content.assets.star}
                      alt=""
                      aria-hidden="true"
                      className="relative h-full w-full"
                      style={{ animation: reduceMotion ? undefined : 'star-pulse 2.6s ease-in-out infinite' }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* NEON GOLD HANDWRITTEN "Merry" & "Christmas" WRITTEN OVER THE TREE (6.0s–8.6s) */}
            <div
              className="pointer-events-none absolute inset-x-0 top-[16%] z-20 flex flex-col items-center sm:top-[17%]"
              aria-label="Merry Christmas"
            >
              <div className="relative -rotate-6">
                <motion.span
                  className="block px-6 py-2 font-script text-5xl leading-none text-[#ffe27a] sm:text-7xl"
                  style={{
                    textShadow:
                      '0 0 12px rgba(255, 226, 122, 0.95), 0 0 30px rgba(255, 180, 50, 0.72), 0 3px 12px rgba(60, 4, 24, 0.8)',
                  }}
                  initial={{ clipPath: 'inset(-20% 100% -20% -20%)', opacity: 0.4 }}
                  animate={
                    showScript
                      ? { clipPath: 'inset(-20% -20% -20% -20%)', opacity: 1 }
                      : { clipPath: 'inset(-20% 100% -20% -20%)', opacity: 0 }
                  }
                  transition={{ duration: reduceMotion ? 0.1 : 1.05, ease: [0.35, 0, 0.25, 1] }}
                >
                  {content.scene1.scriptTop}
                </motion.span>
              </div>
              <div className="relative -mt-4 -rotate-3">
                <motion.span
                  className="block px-8 py-3 font-script text-6xl leading-none text-[#ffe585] sm:text-8xl"
                  style={{
                    textShadow:
                      '0 0 14px rgba(255, 229, 133, 0.98), 0 0 36px rgba(255, 175, 45, 0.75), 0 4px 14px rgba(60, 4, 24, 0.85)',
                  }}
                  initial={{ clipPath: 'inset(-20% 100% -20% -20%)', opacity: 0.4 }}
                  animate={
                    showScript
                      ? {
                          clipPath: 'inset(-20% -20% -20% -20%)',
                          opacity: 1,
                          filter: reduceMotion ? undefined : ['brightness(1)', 'brightness(1.45)', 'brightness(1)'],
                        }
                      : { clipPath: 'inset(-20% 100% -20% -20%)', opacity: 0 }
                  }
                  transition={{
                    clipPath: { duration: reduceMotion ? 0.1 : 1.4, delay: reduceMotion ? 0 : 0.9, ease: [0.35, 0, 0.25, 1] },
                    opacity: { duration: reduceMotion ? 0.1 : 0.6, delay: reduceMotion ? 0 : 0.9 },
                    filter: { duration: 0.9, delay: 2.3, ease: 'easeInOut' },
                  }}
                >
                  {content.scene1.scriptBottom}
                </motion.span>
              </div>
            </div>

            {/* SMALL RED CARD HANGING AT CENTER OF TREE (8.8s) */}
            <div className="absolute left-1/2 top-[56%] z-30 -translate-x-1/2 -translate-y-1/2">
              <AnimatePresence>
                {cardVisibleOnTree && (
                  <motion.div
                    className="relative flex h-16 w-14 flex-col items-center justify-center rounded-md border border-[#ffd166] shadow-[0_6px_22px_rgba(255,209,102,0.55)] sm:h-20 sm:w-16"
                    style={{
                      background: 'linear-gradient(145deg, #df1b48, #920a2a)',
                      transformOrigin: '50% -6px',
                    }}
                    initial={{ scale: 0, opacity: 0, y: 12 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 1.4, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    aria-hidden="true"
                  >
                    <span className="pointer-events-none absolute -top-2.5 left-1/2 h-2.5 w-[1.5px] -translate-x-1/2 bg-gold/90" />
                    <span
                      className="flex flex-col items-center justify-center px-1.5"
                      style={{ animation: reduceMotion ? undefined : 'card-hang-sway 3.2s ease-in-out infinite' }}
                    >
                      <span className="text-[8px] text-gold">✦</span>
                      <span className="font-script text-[11px] leading-tight text-[#ffe592] sm:text-sm">
                        Merry
                      </span>
                      <span className="font-script text-[10px] leading-none text-[#ffe592] sm:text-xs">
                        Christmas
                      </span>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 8 GIFT BOXES IN FRONT OF THE TREE BASE (5.0s–6.0s) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[22%]">
            {GIFT_LAYOUT.map((g, idx) => (
              <motion.img
                key={idx}
                src={content.assets.gifts[g.assetIdx % content.assets.gifts.length]}
                alt=""
                aria-hidden="true"
                className="absolute drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
                style={{
                  left: g.left,
                  bottom: g.bottom,
                  width: g.size,
                  zIndex: g.z,
                  marginLeft: -g.size / 2,
                }}
                initial={{ scale: 0, y: 36, opacity: 0, rotate: g.rot }}
                animate={
                  showGifts
                    ? { scale: 1, y: 0, opacity: 1, rotate: g.rot }
                    : { scale: 0, y: 36, opacity: 0, rotate: g.rot }
                }
                transition={{
                  type: 'spring',
                  stiffness: 340,
                  damping: 17,
                  delay: reduceMotion ? 0 : idx * 0.08,
                }}
              />
            ))}
          </div>
        </div>
      </motion.div>

      {/* 3D Book-Flip Card Overlay */}
      <AnimatePresence>
        {cardModal !== 'none' && (
          <ChristmasCard3D open={cardModal === 'open'} onClose={closeCard} />
        )}
      </AnimatePresence>
    </section>
  )
}
