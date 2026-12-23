import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import Background from '../background/Background'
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

/** Clean placeholder silhouette shown ONLY when tree image is missing. */
function TreePlaceholder({ lit }: { lit: boolean }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 420 600"
        preserveAspectRatio="xMidYMax meet"
        className="h-full w-full"
        fill="none"
        role="img"
        aria-label="Placeholder cây thông"
      >
        <rect x="190" y="510" width="40" height="72" rx="6" fill="var(--navy)" opacity={lit ? 0.85 : 0.5} />
        <path
          d="M210 46 L372 522 Q210 546 48 522 Z"
          fill="var(--pine)"
          fillOpacity={lit ? 0.92 : 0.45}
          stroke={lit ? 'var(--gold)' : 'var(--glass-border)'}
          strokeWidth="2"
          strokeDasharray="8 6"
        />
      </svg>
    </div>
  )
}

export default function Scene1Tree({ active, onNext }: Props) {
  const { reduceMotion, tier } = useApp()
  const [treeMissing, setTreeMissing] = useState(false)
  const liteMode = tier === 'low' || tier === 'none' || (typeof window !== 'undefined' && window.innerWidth < 640)

  // Choreography timeline flags (milestone-only React state; 60fps reveal runs via refs)
  const [revealDone, setRevealDone] = useState(false)
  const [showStar, setShowStar] = useState(false)
  const [showGifts, setShowGifts] = useState(false)
  const [showScript, setShowScript] = useState(false)
  const [showTreeCard, setShowTreeCard] = useState(false)
  const [cardModal, setCardModal] = useState<'none' | 'closed' | 'open'>('none')
  const [rippleOn, setRippleOn] = useState(false)
  const [transitioningOut, setTransitioningOut] = useState(false)

  const dollyRef = useRef<HTMLDivElement | null>(null)
  const maskRef = useRef<HTMLDivElement | null>(null)
  const helixPathRef = useRef<SVGPathElement | null>(null)
  const helixGlowRef = useRef<SVGPathElement | null>(null)
  const helixCoreRef = useRef<SVGPathElement | null>(null)
  const headGroupRef = useRef<SVGGElement | null>(null)
  const dotRefs = useRef<(SVGCircleElement | null)[]>([])
  const rafRef = useRef(0)
  const closeTimersRef = useRef<number[]>([])

  useEffect(() => {
    if (!active) return

    const applyProgress = (eased: number, headY: number, headX: number) => {
      if (dollyRef.current) {
        const s = 1 + (1 - eased) * 0.18
        dollyRef.current.style.transform = `scale(${s.toFixed(4)})`
      }
      if (maskRef.current) {
        if (eased >= 0.999) {
          maskRef.current.style.webkitMaskImage = ''
          maskRef.current.style.maskImage = ''
        } else {
          const headPct = (headY / 600) * 100
          const topStop = Math.max(0, headPct - 10).toFixed(1)
          const botStop = Math.min(100, headPct + 2).toFixed(1)
          const grad = `linear-gradient(to bottom, transparent ${topStop}%, #000 ${botStop}%)`
          maskRef.current.style.webkitMaskImage = grad
          maskRef.current.style.maskImage = grad
        }
      }
      if (helixPathRef.current) {
        helixPathRef.current.style.strokeDashoffset = String(1000 * (1 - eased))
        helixPathRef.current.style.strokeWidth = eased < 1 ? '5.5' : '2.6'
        helixPathRef.current.style.opacity = eased < 1 ? '0.88' : '0.44'
      }
      const showHead = eased > 0.005 && eased < 0.995
      if (helixGlowRef.current) {
        helixGlowRef.current.style.display = showHead ? '' : 'none'
        helixGlowRef.current.style.strokeDashoffset = String(170 - eased * 1000)
      }
      if (helixCoreRef.current) {
        helixCoreRef.current.style.display = showHead ? '' : 'none'
        helixCoreRef.current.style.strokeDashoffset = String(95 - eased * 1000)
      }
      if (headGroupRef.current) {
        headGroupRef.current.style.display = showHead ? '' : 'none'
        headGroupRef.current.setAttribute('transform', `translate(${headX.toFixed(1)} ${headY.toFixed(1)})`)
      }
      for (let i = 0; i < FAIRY_DOTS.length; i++) {
        const el = dotRefs.current[i]
        if (!el) continue
        const visible = eased > 0.15 && (eased >= 0.99 || FAIRY_DOTS[i].y >= headY)
        el.style.opacity = visible ? '1' : '0'
      }
    }

    if (reduceMotion) {
      applyProgress(1, 32, 200)
      setRevealDone(true)
      setShowStar(true)
      setShowGifts(true)
      setShowScript(true)
      setShowTreeCard(true)
      const id = window.setTimeout(() => setCardModal('open'), 600)
      return () => window.clearTimeout(id)
    }

    const totalLen = helixPathRef.current?.getTotalLength() ?? 1400
    const startTime = performance.now()
    const revealDuration = 3500

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / revealDuration)
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

      let hx = 200
      let hy = 32
      if (helixPathRef.current) {
        const pt = helixPathRef.current.getPointAtLength(eased * totalLen)
        hx = pt.x
        hy = pt.y
      }
      applyProgress(eased, hy, hx)

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setRevealDone(true)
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
      if (!liteMode) {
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
  }, [active, reduceMotion, liteMode])

  useEffect(() => {
    return () => {
      closeTimersRef.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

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

  // Auto-close the card 9s after it opens (same as tapping the card), then auto-advance to Scene 2
  const closeCardRef = useRef(closeCard)
  closeCardRef.current = closeCard
  useEffect(() => {
    if (cardModal !== 'open' || transitioningOut) return
    let elapsed = 0
    const step = 250
    const id = window.setInterval(() => {
      if (document.hidden) return
      elapsed += step
      if (elapsed >= 9000) {
        window.clearInterval(id)
        closeCardRef.current()
      }
    }, step)
    return () => window.clearInterval(id)
  }, [cardModal, transitioningOut])

  const isZoomed = cardModal !== 'none'
  const cardVisibleOnTree = showTreeCard && cardModal === 'none'
  const _revealDone = revealDone
  void _revealDone

  return (
    <section
      className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden select-none"
      aria-label="Cảnh 1: Cây thông và thiệp Giáng sinh"
    >
      {/* Shared Winter Night Blue Background + Soft Ice-Blue Tree Halo (#cfe6ff ~35%) */}
      <Background variant="sky" showVillage showSnow showTreeHalo />

      {/* Optional brief SVG turbulence ripple filter */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="cardRippleFilter">
            <feTurbulence type="fractalNoise" baseFrequency="0.025 0.04" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="9" />
          </filter>
        </defs>
      </svg>

      {/* 4 CORNER DECORATIONS — slightly desaturated to harmonize with Winter Night Blue */}
      <img
        src={content.assets.cornerBranch}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 -top-2 z-20 w-28 origin-top-left sm:w-40 lg:w-48"
        style={{
          filter: 'saturate(0.68) brightness(0.96) drop-shadow(0 6px 14px rgba(14, 31, 69, 0.35))',
          animation: reduceMotion ? undefined : 'corner-sway 5.4s ease-in-out infinite',
        }}
      />
      <div className="pointer-events-none absolute -right-2 -top-2 z-20 w-28 -scale-x-100 sm:w-40 lg:w-48">
        <img
          src={content.assets.cornerBranch}
          alt=""
          aria-hidden="true"
          className="h-auto w-full origin-top-left"
          style={{
            filter: 'saturate(0.68) brightness(0.96) drop-shadow(0 6px 14px rgba(14, 31, 69, 0.35))',
            animation: reduceMotion ? undefined : 'corner-sway 5.8s ease-in-out infinite',
          }}
        />
      </div>
      <img
        src={content.assets.reindeer}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-1 z-20 w-24 opacity-95 sm:bottom-3 sm:left-4 sm:w-36 lg:w-44"
        style={{
          filter: 'saturate(0.72) brightness(0.96) drop-shadow(0 8px 16px rgba(14, 31, 69, 0.32))',
        }}
      />
      <img
        src={content.assets.reindeer}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 right-1 z-20 w-24 -scale-x-100 opacity-95 sm:bottom-3 sm:right-4 sm:w-36 lg:w-44"
        style={{
          filter: 'saturate(0.72) brightness(0.96) drop-shadow(0 8px 16px rgba(14, 31, 69, 0.32))',
        }}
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
            ? liteMode
              ? 'brightness(0.45)'
              : 'brightness(0.45) blur(4px)'
            : rippleOn
              ? 'url(#cardRippleFilter)'
              : 'brightness(1)',
        }}
        transition={{ duration: reduceMotion ? 0.2 : 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* TREE CONTAINER — exact 2:3 ratio matching cay_thong.png on every viewport */}
        <div
          className="relative aspect-[2/3]"
          style={{ width: 'min(92vw, calc(80dvh * 2 / 3), 560px)' }}
        >
          {/* Soft elliptical moonlit-gold snow glow underneath the tree & gifts */}
          <motion.div
            className="pointer-events-none absolute bottom-[1%] left-1/2 h-14 w-[92%] -translate-x-1/2 rounded-full blur-xl sm:h-16"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 209, 102, 0.45) 0%, rgba(207, 230, 255, 0.32) 55%, transparent 78%)',
            }}
            animate={{ opacity: showGifts ? 1 : 0.35 }}
            transition={{ duration: 0.7 }}
          />

          {/* Dolly-out wrapper (origin at bottom: GPU-only scale 1.18 -> 1) */}
          <div
            ref={dollyRef}
            className="relative h-full w-full origin-bottom will-change-transform"
            style={{ transform: 'scale(1.18)' }}
          >
            {/* LAYER 1 (Bottom): Darkened / desaturated tree */}
            <div
              className="absolute inset-0"
              style={{
                filter: liteMode
                  ? 'brightness(0.22) saturate(0.3)'
                  : 'brightness(0.22) saturate(0.3) blur(1.5px)',
              }}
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

            {/* LAYER 2 (Top): Full-color tree with soft-edge ~12% bottom-to-top mask */}
            <div
              ref={maskRef}
              className="absolute inset-0"
              style={{
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 100%, #000 100%)',
                maskImage: 'linear-gradient(to bottom, transparent 100%, #000 100%)',
              }}
            >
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

            {/* SPIRAL HELIX LIGHT RIBBON (--gold neon) */}
            <svg
              viewBox="0 0 400 600"
              preserveAspectRatio="xMidYMax meet"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {!liteMode && (
                  <>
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
                  </>
                )}
                <linearGradient id="helixGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.38" />
                  <stop offset="55%" stopColor="var(--gold-soft)" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="var(--text)" stopOpacity="1" />
                </linearGradient>
                <radialGradient id="headSpark" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--text)" stopOpacity="1" />
                  <stop offset="30%" stopColor="var(--gold-soft)" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="var(--gold)" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
                </radialGradient>
              </defs>

              <path
                ref={helixPathRef}
                d={HELIX_PATH}
                fill="none"
                stroke="url(#helixGrad)"
                strokeWidth={5.5}
                strokeLinecap="round"
                pathLength={1000}
                strokeDasharray="1000"
                strokeDashoffset={1000}
                opacity={0.88}
                filter={liteMode ? undefined : 'url(#helixSoftGlow)'}
              />

              <path
                ref={helixGlowRef}
                d={HELIX_PATH}
                fill="none"
                stroke="var(--gold)"
                strokeWidth="12"
                strokeLinecap="round"
                pathLength={1000}
                strokeDasharray="170 1000"
                strokeDashoffset={170}
                opacity={liteMode ? 0.34 : 0.52}
                filter={liteMode ? undefined : 'url(#helixOuterGlow)'}
                style={{ display: 'none' }}
              />
              <path
                ref={helixCoreRef}
                d={HELIX_PATH}
                fill="none"
                stroke="var(--text)"
                strokeWidth="6.5"
                strokeLinecap="round"
                pathLength={1000}
                strokeDasharray="95 1000"
                strokeDashoffset={95}
                filter={liteMode ? undefined : 'url(#helixOuterGlow)'}
                style={{ display: 'none' }}
              />
              <g ref={headGroupRef} style={{ display: 'none' }}>
                <circle cx={0} cy={0} r="22" fill="url(#headSpark)" />
                <circle cx={0} cy={0} r="6" fill="var(--text)" />
              </g>

              {FAIRY_DOTS.map((pt, i) => (
                <circle
                  key={i}
                  ref={(el) => {
                    dotRefs.current[i] = el
                  }}
                  cx={pt.x}
                  cy={pt.y}
                  r={showStar ? 4 : 3}
                  fill="var(--gold-soft)"
                  filter={liteMode ? undefined : 'url(#helixSoftGlow)'}
                  style={{
                    opacity: 0,
                    transformOrigin: `${pt.x}px ${pt.y}px`,
                    animation: reduceMotion
                      ? undefined
                      : `bauble-twinkle ${(1.5 + (i % 4) * 0.45).toFixed(2)}s ease-in-out ${pt.d}s infinite`,
                  }}
                />
              ))}
            </svg>

            {/* 8-POINTED GOLDEN STAR (--gold) */}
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
                          'repeating-conic-gradient(from 0deg, rgba(255, 230, 153, 0.62) 0deg 5deg, transparent 5deg 45deg)',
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

            {/* NEON GOLD HANDWRITTEN "Merry" & "Christmas" (--gold) */}
            <div
              className="pointer-events-none absolute inset-x-0 top-[16%] z-20 flex flex-col items-center sm:top-[17%]"
              aria-label="Merry Christmas"
            >
              <div className="relative -rotate-6">
                <motion.span
                  className="block px-6 py-2 font-script text-5xl leading-none text-gold sm:text-7xl"
                  style={{
                    textShadow:
                      '0 0 12px rgba(255, 209, 102, 0.95), 0 0 30px rgba(255, 209, 102, 0.65), 0 3px 12px rgba(14, 31, 69, 0.78)',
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
                  className="block px-8 py-3 font-script text-6xl leading-none text-gold sm:text-8xl"
                  style={{
                    textShadow:
                      '0 0 14px rgba(255, 209, 102, 0.98), 0 0 36px rgba(255, 209, 102, 0.72), 0 4px 14px rgba(14, 31, 69, 0.82)',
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

            {/* SMALL WINTER BLUE CARD HANGING AT CENTER OF TREE (8.8s) */}
            <div className="absolute left-1/2 top-[56%] z-30 -translate-x-1/2 -translate-y-1/2">
              <AnimatePresence>
                {cardVisibleOnTree && (
                  <motion.div
                    className="relative flex h-16 w-14 flex-col items-center justify-center rounded-md border border-gold sm:h-20 sm:w-16"
                    style={{
                      background: 'linear-gradient(145deg, var(--sky-mid), var(--navy))',
                      boxShadow: '0 6px 22px rgba(20, 50, 110, 0.5), 0 0 18px rgba(255, 209, 102, 0.45)',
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
                      <span className="font-script text-[11px] leading-tight text-gold sm:text-sm">
                        Merry
                      </span>
                      <span className="font-script text-[10px] leading-none text-gold sm:text-xs">
                        Christmas
                      </span>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 8 GIFT BOXES IN FRONT OF THE TREE BASE (red/gold/white gifts kept) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[22%]">
            {GIFT_LAYOUT.map((g, idx) => (
              <motion.img
                key={idx}
                src={content.assets.gifts[g.assetIdx % content.assets.gifts.length]}
                alt=""
                aria-hidden="true"
                className="absolute"
                style={{
                  left: g.left,
                  bottom: g.bottom,
                  width: g.size,
                  zIndex: g.z,
                  marginLeft: -g.size / 2,
                  filter: 'drop-shadow(0 8px 14px rgba(14, 31, 69, 0.4))',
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
