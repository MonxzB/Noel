import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { content, type StickerItem, type StickerTheme } from '../../content'
import { useApp } from '../../context/AppContext'
import { emitSparkles } from '../../lib/events'
import Background from '../background/Background'
import FinaleOverlay from './FinaleOverlay'
import Scene3Events from './Scene3Events'

type DepthLayer = 'far' | 'mid' | 'near'
type MotionKind = 'bob' | 'sway' | 'spin'

interface GalaxyStickerSlot {
  id: number
  layer: DepthLayer
  stickerIdx: number
  baseSize: number
  scaleFactor: number // 0.6 – 1.6
  speedMul: number
  maxOpacity: number
  parallaxMul: number
  x: number
  y: number
  z: number
  tilt: number
  motionKind: MotionKind
  bobPhase: number
  bobFreq: number
  bobAmp: number
  swayFreq: number
  swayAmp: number
  spinSpeed: number
}

interface GalaxyPhraseItem {
  id: number
  text: string
  x: number
  y: number
  z: number
  fontSize: number
}

interface ActiveBubble {
  id: number
  text: string
  x: number
  y: number
  avatarSrc?: string
  isPortrait?: boolean
}

interface GalaxyPortraitItem {
  id: number
  src: string
  title: string
  message: string
  width: number
  height: number
  x: number
  y: number
  z: number
  tilt: number
  bobPhase: number
  bobFreq: number
}

const Z_FAR = -1650
const Z_NEAR = 340
const Z_SPAN = Z_NEAR - Z_FAR
const RECENT_HISTORY_LIMIT = 6
const ALL_THEMES: StickerTheme[] = ['sweet', 'animals', 'weather', 'decor', 'faces']

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Weighted theme diversity picker:
 * - Rotates themes (heavily prefers themes different from lastTheme)
 * - Never repeats any sticker spawned in the last 6 spawns
 * - Never matches any forbidden neighbor sticker index
 */
function pickDiverseSticker(
  list: StickerItem[],
  recent: number[],
  lastTheme: StickerTheme | null,
  forbidden: Set<number>,
  rnd: () => number
): { idx: number; theme: StickerTheme } {
  const recentSet = new Set(recent.slice(-RECENT_HISTORY_LIMIT))

  // Build candidate indices respecting both history and neighbor exclusions
  const strictCandidates: number[] = []
  for (let i = 0; i < list.length; i++) {
    if (!recentSet.has(i) && !forbidden.has(i)) strictCandidates.push(i)
  }
  const pool =
    strictCandidates.length > 0
      ? strictCandidates
      : list.map((_, i) => i).filter((i) => !forbidden.has(i))

  // Count how many candidates exist per theme & pick theme with weighted rotation
  const themeBuckets = new Map<StickerTheme, number[]>()
  for (const t of ALL_THEMES) themeBuckets.set(t, [])
  for (const idx of pool) {
    themeBuckets.get(list[idx].theme)?.push(idx)
  }

  let totalWeight = 0
  const weightedThemes: { theme: StickerTheme; weight: number; items: number[] }[] = []
  for (const theme of ALL_THEMES) {
    const items = themeBuckets.get(theme) || []
    if (items.length === 0) continue
    // Strongly alternate themes so consecutive spawns feel varied
    const w = theme === lastTheme ? 0.12 : 1.0
    weightedThemes.push({ theme, weight: w, items })
    totalWeight += w
  }

  let r = rnd() * totalWeight
  let chosenBucket = weightedThemes[0]
  for (const b of weightedThemes) {
    r -= b.weight
    if (r <= 0) {
      chosenBucket = b
      break
    }
  }

  const pickIdx = chosenBucket.items[Math.floor(rnd() * chosenBucket.items.length)]
  return { idx: pickIdx, theme: chosenBucket.theme }
}

/** Pre-rendered crisp 6-pointed sparkling white snowflake sprite. */
function makeSnowflakeSprite(size = 48) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const m = size / 2
  const r = m * 0.78

  const grd = g.createRadialGradient(m, m, 0, m, m, m)
  grd.addColorStop(0, 'rgba(255,255,255,0.85)')
  grd.addColorStop(0.35, 'rgba(207,230,255,0.32)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)

  g.save()
  g.translate(m, m)
  g.strokeStyle = '#ffffff'
  g.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    g.lineWidth = size * 0.045
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -r)
    g.stroke()
    g.lineWidth = size * 0.032
    g.beginPath()
    g.moveTo(0, -r * 0.45)
    g.lineTo(-r * 0.22, -r * 0.65)
    g.moveTo(0, -r * 0.45)
    g.lineTo(r * 0.22, -r * 0.65)
    g.moveTo(0, -r * 0.72)
    g.lineTo(-r * 0.16, -r * 0.88)
    g.moveTo(0, -r * 0.72)
    g.lineTo(r * 0.16, -r * 0.88)
    g.stroke()
  }
  g.restore()
  return c
}

/** 6-pointed sparkling snowflakes Canvas overlay (DPR <= 2, scales with snowBoost). */
function SixPointSnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { reduceMotion, snowBoost } = useApp()
  const cfg = useRef({ reduceMotion, snowBoost })
  cfg.current = { reduceMotion, snowBoost }

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const sprite = makeSnowflakeSprite(48)
    let w = 0
    let h = 0
    let raf = 0
    let last = 0
    let running = false

    interface Flake {
      x: number
      y: number
      size: number
      vy: number
      vx: number
      rot: number
      vrot: number
      phase: number
      alpha: number
    }

    let flakes: Flake[] = []
    const makeFlake = (fromTop = false): Flake => ({
      x: Math.random() * w,
      y: fromTop ? -30 - Math.random() * 50 : Math.random() * h,
      size: 12 + Math.random() * 20,
      vy: 28 + Math.random() * 48,
      vx: (Math.random() - 0.5) * 18,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.1,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.5,
    })

    const targetCount = () => {
      const mobile = window.innerWidth < 640
      const base = cfg.current.reduceMotion ? 16 : mobile ? 30 : 48
      return Math.round(base * cfg.current.snowBoost)
    }

    const sync = () => {
      const n = targetCount()
      while (flakes.length < n) flakes.push(makeFlake(last > 0))
      if (flakes.length > n) flakes.length = n
    }

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const frame = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      const time = t / 1000
      const speedMul = cfg.current.reduceMotion ? 0.25 : 1 + (cfg.current.snowBoost - 1) * 0.35

      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.y += f.vy * dt * speedMul
        f.x += (f.vx + Math.sin(time * 0.9 + f.phase) * 14) * dt
        f.rot += f.vrot * dt
        if (f.y > h + 36) Object.assign(f, makeFlake(true))
        if (f.x < -36) f.x = w + 32
        if (f.x > w + 36) f.x = -32

        const twinkle = 0.72 + 0.28 * Math.sin(time * 2.6 + f.phase)
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.rot)
        ctx.globalAlpha = f.alpha * twinkle
        ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    }

    const loop = (t: number) => {
      frame(t)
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
    sync()
    start()
    const syncTimer = window.setInterval(sync, 450)
    const onResize = () => {
      resize()
      sync()
    }
    const onVis = () => (document.hidden ? stop() : start())
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      window.clearInterval(syncTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
      aria-hidden="true"
    />
  )
}

/** Fixed white dripping snow/icing border along the top edge. */
function SnowIcingTop() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 1440 84"
        className="h-[46px] w-full sm:h-[62px] lg:h-[72px]"
        style={{ filter: 'drop-shadow(0 6px 14px rgba(14, 31, 69, 0.36))' }}
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="icingGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="var(--snow)" />
            <stop offset="100%" stopColor="var(--snow-shadow)" />
          </linearGradient>
        </defs>
        <path
          d="M0 0 H1440 V26
             C1412 26, 1408 58, 1386 58 C1364 58, 1362 28, 1332 28
             C1300 28, 1296 72, 1268 72 C1240 72, 1236 30, 1204 30
             C1176 30, 1172 52, 1148 52 C1124 52, 1120 26, 1084 26
             C1052 26, 1048 76, 1018 76 C988 76, 984 28, 948 28
             C920 28, 916 54, 890 54 C864 54, 860 24, 826 24
             C794 24, 788 68, 760 68 C732 68, 728 28, 694 28
             C662 28, 658 58, 632 58 C606 58, 602 26, 568 26
             C534 26, 528 78, 498 78 C468 78, 464 28, 430 28
             C402 28, 398 52, 372 52 C346 52, 342 26, 306 26
             C274 26, 268 70, 240 70 C212 70, 208 30, 174 30
             C144 30, 140 56, 116 56 C92 56, 88 26, 54 26
             C28 26, 20 48, 0 44 Z"
          fill="url(#icingGrad)"
        />
      </svg>
    </div>
  )
}

const STICKER_OUTLINE_FILTER =
  'drop-shadow(1.5px 0 0 #ffffff) drop-shadow(-1.5px 0 0 #ffffff) drop-shadow(0 1.5px 0 #ffffff) drop-shadow(0 -1.5px 0 #ffffff) drop-shadow(0 6px 14px rgba(14, 31, 69, 0.42))'
const STICKER_MOBILE_FILTER = 'drop-shadow(0 6px 12px rgba(14, 31, 69, 0.4))'

export default function Scene3Galaxy() {
  const { reduceMotion, tier } = useApp()
  const [tapCount, setTapCount] = useState(0)
  const [bouncingId, setBouncingId] = useState<number | null>(null)
  const [bubble, setBubble] = useState<ActiveBubble | null>(null)
  const [timerReady, setTimerReady] = useState(false)
  const [finaleOpen, setFinaleOpen] = useState(false)
  const [autoSequence, setAutoSequence] = useState<'idle' | 'flying' | 'clicking'>('idle')
  const [rainTrigger, setRainTrigger] = useState(0)

  const tappedSlotsRef = useRef<Set<number>>(new Set())
  const bubbleTimerRef = useRef<number | null>(null)
  const bounceTimerRef = useRef<number | null>(null)
  const autoClickTimerRef = useRef<number | null>(null)
  const autoOpenTimerRef = useRef<number | null>(null)
  const lastBgTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 })

  const [compact, setCompact] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 640 : false))
  useEffect(() => {
    const onResize = () => setCompact(window.innerWidth < 640)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const bubbleActiveRef = useRef(false)
  bubbleActiveRef.current = bubble !== null
  const autoOpenedRef = useRef(false)

  // Show "Một điều nữa 💌" pill after ~5s (or >= 3 taps), then fly it to center & auto-click at 10s
  useEffect(() => {
    const pillTimer = window.setTimeout(() => setTimerReady(true), 5000)

    const targetMs = content.scene3.autoOpenFinaleMs ?? 10000
    let elapsed = 0
    const step = 250
    const interval = window.setInterval(() => {
      if (autoOpenedRef.current || document.hidden) return
      elapsed += step
      if (elapsed >= targetMs && !bubbleActiveRef.current) {
        autoOpenedRef.current = true
        setTimerReady(true)
        window.clearInterval(interval)

        if (reduceMotion) {
          setFinaleOpen(true)
          return
        }

        setAutoSequence('flying')
        autoClickTimerRef.current = window.setTimeout(() => {
          setAutoSequence('clicking')
          autoOpenTimerRef.current = window.setTimeout(() => {
            setAutoSequence('idle')
            setFinaleOpen(true)
          }, 680)
        }, 900)
      }
    }, step)

    return () => {
      window.clearTimeout(pillTimer)
      window.clearInterval(interval)
      if (autoClickTimerRef.current) window.clearTimeout(autoClickTimerRef.current)
      if (autoOpenTimerRef.current) window.clearTimeout(autoOpenTimerRef.current)
    }
  }, [reduceMotion])

  const openFinaleNow = useCallback(() => {
    autoOpenedRef.current = true
    if (autoClickTimerRef.current) window.clearTimeout(autoClickTimerRef.current)
    if (autoOpenTimerRef.current) window.clearTimeout(autoOpenTimerRef.current)
    setAutoSequence('idle')
    setFinaleOpen(true)
  }, [])
  const showFinaleTrigger = timerReady || tapCount >= 3 || autoSequence !== 'idle'

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current)
      if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current)
    }
  }, [])

  const liteMode = compact || tier === 'low' || tier === 'none'

  // Pooled 32–38 stickers across 3 depth layers + 10 Ghibli portrait cards + 12 floating Vietnamese phrases
  const { slots, portraits, phrases, initialHistory, initialLastTheme } = useMemo(() => {
    const rnd = mulberry32(251226)
    const stickerCount = compact ? 32 : 38
    const spreadX = compact ? 330 : 690
    const spreadY = compact ? 420 : 400
    const srcList = content.stickers
    const basePx = compact ? 64 : 78

    const recent: number[] = []
    let lastTheme: StickerTheme | null = null
    const sSlots: GalaxyStickerSlot[] = []

    for (let i = 0; i < stickerCount; i++) {
      // 3 depth layers: ~38% far, ~34% mid, ~28% near
      const mod = i % 10
      const layer: DepthLayer = mod < 4 ? 'far' : mod < 7 ? 'mid' : 'near'

      const scaleFactor =
        layer === 'far'
          ? 0.6 + rnd() * 0.24 // 0.60 – 0.84
          : layer === 'mid'
            ? 0.9 + rnd() * 0.28 // 0.90 – 1.18
            : 1.22 + rnd() * 0.38 // 1.22 – 1.60

      const speedMul = layer === 'far' ? 0.68 : layer === 'mid' ? 1.0 : 1.32
      const maxOpacity = layer === 'far' ? 0.62 : layer === 'mid' ? 0.9 : 1.0
      const parallaxMul = layer === 'far' ? 0.65 : layer === 'mid' ? 1.0 : 1.35

      const angle = rnd() * Math.PI * 2
      const rad = 0.2 + 0.8 * Math.sqrt(rnd())
      const x = Math.cos(angle) * rad * spreadX
      const y = Math.sin(angle) * rad * spreadY
      const z = Z_FAR + (i / stickerCount) * Z_SPAN

      // Prevent identical stickers from sitting adjacent in 3D space or sequence
      const forbidden = new Set<number>()
      for (const prev of sSlots) {
        const dist2D = Math.hypot(prev.x - x, prev.y - y)
        const distZ = Math.abs(prev.z - z)
        if (dist2D < 210 && distZ < 320) forbidden.add(prev.stickerIdx)
      }
      if (sSlots.length > 0) forbidden.add(sSlots[sSlots.length - 1].stickerIdx)

      const picked = pickDiverseSticker(srcList, recent, lastTheme, forbidden, rnd)
      recent.push(picked.idx)
      if (recent.length > RECENT_HISTORY_LIMIT) recent.shift()
      lastTheme = picked.theme

      const mRoll = rnd()
      const motionKind: MotionKind = mRoll < 0.36 ? 'bob' : mRoll < 0.72 ? 'sway' : 'spin'

      sSlots.push({
        id: i,
        layer,
        stickerIdx: picked.idx,
        baseSize: Math.round(basePx * scaleFactor),
        scaleFactor,
        speedMul,
        maxOpacity,
        parallaxMul,
        x,
        y,
        z,
        tilt: (rnd() - 0.5) * 30, // ±15°
        motionKind,
        bobPhase: rnd() * Math.PI * 2,
        bobFreq: 1.25 + rnd() * 1.15,
        bobAmp: (layer === 'far' ? 4 : layer === 'mid' ? 6 : 8) + rnd() * 4,
        swayFreq: 0.9 + rnd() * 0.9,
        swayAmp: 4.5 + rnd() * 4.5,
        spinSpeed: (rnd() < 0.5 ? 1 : -1) * (5 + rnd() * 7),
      })
    }

    const rawPhrases = content.scene3.phrases
    const phraseCount = Math.max(rawPhrases.length, 12)
    const tItems: GalaxyPhraseItem[] = Array.from({ length: phraseCount }, (_, i) => {
      const text = rawPhrases[i % rawPhrases.length]
      const x = (rnd() - 0.5) * spreadX * 1.35
      const y = (rnd() - 0.5) * spreadY * 1.45
      const z = Z_FAR + ((i + 0.5) / phraseCount) * Z_SPAN
      return {
        id: i,
        text,
        x,
        y,
        z,
        fontSize: compact ? 18 + (i % 3) * 3 : 22 + (i % 3) * 5,
      }
    })

    const gItems: GalaxyPortraitItem[] = content.ghibli.gallery.map((g, i) => {
      const side = i % 2 === 0 ? -1 : 1
      const x = side * (compact ? 110 + rnd() * 170 : 210 + rnd() * 420)
      const y = (rnd() - 0.5) * (compact ? 520 : 460)
      const z = Z_FAR + ((i + 0.35) / content.ghibli.gallery.length) * Z_SPAN
      const w = compact ? 74 + (i % 3) * 8 : 96 + (i % 3) * 12
      return {
        id: i,
        src: g.src,
        title: g.title,
        message: g.message,
        width: w,
        height: Math.round(w * 1.24),
        x,
        y,
        z,
        tilt: (rnd() - 0.5) * 18,
        bobPhase: rnd() * Math.PI * 2,
        bobFreq: 1.05 + rnd() * 0.6,
      }
    })

    return {
      slots: sSlots,
      portraits: gItems,
      phrases: tItems,
      initialHistory: recent,
      initialLastTheme: lastTheme,
    }
  }, [compact])

  // Direct DOM & mutable pool refs for 60fps loop
  const stickerEls = useRef<(HTMLButtonElement | null)[]>([])
  const stickerImgs = useRef<(HTMLImageElement | null)[]>([])
  const stickerIdxRef = useRef<number[]>([])
  const stickerAnimRef = useRef<boolean[]>([])
  const portraitEls = useRef<(HTMLButtonElement | null)[]>([])
  const zPortraits = useRef<number[]>([])
  const phraseEls = useRef<(HTMLDivElement | null)[]>([])
  const zStickers = useRef<number[]>([])
  const zPhrases = useRef<number[]>([])
  const recentHistoryRef = useRef<number[]>([])
  const lastThemeRef = useRef<StickerTheme | null>(null)
  const cam = useRef({ tx: 0, ty: 0, x: 0, y: 0 })
  const drag = useRef({ down: false, sx: 0, sy: 0, cx: 0, cy: 0, moved: false })

  const pausedRef = useRef(false)
  pausedRef.current = finaleOpen
  const rmRef = useRef(reduceMotion)
  rmRef.current = reduceMotion
  const liteRef = useRef(liteMode)
  liteRef.current = liteMode

  useEffect(() => {
    zStickers.current = slots.map((s) => s.z)
    stickerIdxRef.current = slots.map((s) => s.stickerIdx)
    stickerAnimRef.current = slots.map(() => false)
    zPortraits.current = portraits.map((p) => p.z)
    zPhrases.current = phrases.map((p) => p.z)
    recentHistoryRef.current = [...initialHistory]
    lastThemeRef.current = initialLastTheme
    // Ensure reused DOM <img> nodes after viewport breakpoint change reset cleanly to staticSrc
    for (let i = 0; i < slots.length; i++) {
      const imgEl = stickerImgs.current[i]
      const data = content.stickers[slots[i].stickerIdx]
      if (imgEl && data) {
        imgEl.src = data.staticSrc
        imgEl.alt = data.alt
        imgEl.dataset.animated = 'false'
      }
    }
  }, [slots, portraits, phrases, initialHistory, initialLastTheme])

  // Main 3D camera, Z-pool recycling, diversity rules & max-14 animated cap loop
  useEffect(() => {
    let raf = 0
    let last = 0
    let running = false
    let animCheckAccum = 0
    const srcList = content.stickers

    const renderFrame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      const tSec = now / 1000

      cam.current.x += (cam.current.tx - cam.current.x) * 0.08
      cam.current.y += (cam.current.ty - cam.current.y) * 0.08
      const cx = cam.current.x
      const cy = cam.current.y
      // Under reduceMotion: gentle slow drift, no bobbing/swaying/events
      const baseSpeed = pausedRef.current ? 0 : rmRef.current ? 26 : 118

      const animCandidates: { idx: number; z: number }[] = []

      for (let i = 0; i < slots.length; i++) {
        const el = stickerEls.current[i]
        if (!el) continue
        const slot = slots[i]

        let z = (zStickers.current[i] ?? slot.z) + baseSpeed * slot.speedMul * dt
        if (z > Z_NEAR) {
          z -= Z_SPAN
          // Recycle pooled slot with a new diverse sticker respecting last-6 + neighbor rules
          const forbidden = new Set<number>()
          for (let j = 0; j < slots.length; j++) {
            if (j === i) continue
            const otherZ = zStickers.current[j] ?? slots[j].z
            if (Math.abs(otherZ - z) < 340 && Math.hypot(slots[j].x - slot.x, slots[j].y - slot.y) < 220) {
              forbidden.add(stickerIdxRef.current[j])
            }
          }
          const picked = pickDiverseSticker(
            srcList,
            recentHistoryRef.current,
            lastThemeRef.current,
            forbidden,
            Math.random
          )
          stickerIdxRef.current[i] = picked.idx
          recentHistoryRef.current.push(picked.idx)
          if (recentHistoryRef.current.length > RECENT_HISTORY_LIMIT) {
            recentHistoryRef.current.shift()
          }
          lastThemeRef.current = picked.theme

          const nextData = srcList[picked.idx]
          const imgEl = stickerImgs.current[i]
          if (imgEl) {
            // Reset to staticSrc at Z_FAR; animation budget will upgrade it when near
            stickerAnimRef.current[i] = false
            imgEl.src = nextData.staticSrc
            imgEl.alt = nextData.alt
            imgEl.dataset.animated = 'false'
          }
          el.setAttribute(
            'aria-label',
            nextData.message ? `${nextData.alt}: ${nextData.message}` : nextData.alt
          )
          el.dataset.hasMessage = nextData.message ? 'true' : 'false'
        }
        zStickers.current[i] = z

        const farFade = Math.max(0, Math.min(1, (z - Z_FAR) / 360))
        const nearFade = Math.max(0, Math.min(1, (Z_NEAR - z) / 210))
        const opacity = farFade * nearFade * slot.maxOpacity

        let bobY = 0
        let rot = slot.tilt
        if (!rmRef.current) {
          bobY = Math.sin(tSec * slot.bobFreq + slot.bobPhase) * slot.bobAmp
          if (slot.motionKind === 'sway') {
            rot += Math.sin(tSec * slot.swayFreq + slot.bobPhase) * slot.swayAmp
          } else if (slot.motionKind === 'spin') {
            rot += (tSec * slot.spinSpeed) % 360
          }
        }

        const parallax = slot.parallaxMul * (0.65 + (z - Z_FAR) / 1800)
        const px = slot.x + cx * parallax
        const py = slot.y + bobY + cy * parallax

        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${z.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`
        el.style.opacity = opacity.toFixed(3)
        el.style.pointerEvents = opacity > 0.22 && !pausedRef.current ? 'auto' : 'none'

        // Eligible for animated WebP: only near/mid visible stickers (far layer always stays static)
        if (!rmRef.current && slot.layer !== 'far' && opacity > 0.2 && z > -1050) {
          animCandidates.push({ idx: i, z })
        }
      }

      // Enforce hard cap: <= 14 animated stickers simultaneously (<= 10 on mobile/low-tier)
      animCheckAccum += dt * 1000
      if (animCheckAccum >= 120 || now === 0) {
        animCheckAccum = 0
        const maxAnim = rmRef.current ? 0 : liteRef.current ? 10 : 14
        animCandidates.sort((a, b) => b.z - a.z)
        const activeSet = new Set<number>()
        for (let k = 0; k < Math.min(maxAnim, animCandidates.length); k++) {
          activeSet.add(animCandidates[k].idx)
        }

        for (let i = 0; i < slots.length; i++) {
          const wantAnim = activeSet.has(i)
          if (wantAnim !== stickerAnimRef.current[i]) {
            stickerAnimRef.current[i] = wantAnim
            const imgEl = stickerImgs.current[i]
            const data = srcList[stickerIdxRef.current[i] ?? slots[i].stickerIdx]
            if (imgEl && data) {
              imgEl.src = wantAnim ? data.src : data.staticSrc
              imgEl.dataset.animated = wantAnim ? 'true' : 'false'
            }
          }
        }
      }

      // Update 10 floating Ghibli / illustration portrait cards
      for (let i = 0; i < portraits.length; i++) {
        const el = portraitEls.current[i]
        if (!el) continue
        const item = portraits[i]
        let z = (zPortraits.current[i] ?? item.z) + baseSpeed * 0.86 * dt
        if (z > Z_NEAR) z -= Z_SPAN
        zPortraits.current[i] = z

        const farFade = Math.max(0, Math.min(1, (z - Z_FAR) / 360))
        const nearFade = Math.max(0, Math.min(1, (Z_NEAR - z) / 220))
        const opacity = farFade * nearFade * 0.94
        const bobY = rmRef.current ? 0 : Math.sin(tSec * item.bobFreq + item.bobPhase) * 6
        const px = item.x + cx * 0.92
        const py = item.y + bobY + cy * 0.92

        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${z.toFixed(1)}px) rotate(${item.tilt.toFixed(1)}deg)`
        el.style.opacity = opacity.toFixed(3)
        el.style.pointerEvents = opacity > 0.25 && !pausedRef.current ? 'auto' : 'none'
      }

      // Update floating Vietnamese phrases + glow sweep near sweet-spot depth
      for (let i = 0; i < phrases.length; i++) {
        const el = phraseEls.current[i]
        if (!el) continue
        let z = (zPhrases.current[i] ?? phrases[i].z) + baseSpeed * 1.04 * dt
        if (z > Z_NEAR) z -= Z_SPAN
        zPhrases.current[i] = z

        const item = phrases[i]
        const farFade = Math.max(0, Math.min(1, (z - Z_FAR) / 320))
        const nearFade = Math.max(0, Math.min(1, (Z_NEAR - z) / 220))
        const opacity = farFade * nearFade
        const px = item.x + cx * 1.15
        const py = item.y + cy * 1.15

        const sweet = Math.max(0, 1 - Math.abs(z + 60) / 240)
        const glow = 8 + sweet * 26
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%)`
        el.style.opacity = Math.min(1, opacity * (0.85 + sweet * 0.25)).toFixed(3)
        el.style.textShadow =
          sweet > 0.35
            ? `0 0 ${glow.toFixed(0)}px rgba(255, 255, 255, 0.96), 0 0 ${(glow * 1.6).toFixed(0)}px rgba(207, 230, 255, 0.85)`
            : '0 2px 12px rgba(14, 31, 69, 0.65)'
      }
    }

    const loop = (t: number) => {
      renderFrame(t)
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

    renderFrame(0)
    start()
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [slots, portraits, phrases])

  const showBubbleAt = useCallback(
    (
      cx: number,
      topY: number,
      text: string,
      opts?: { avatarSrc?: string; isPortrait?: boolean }
    ) => {
      const bubbleW = Math.min(opts?.isPortrait ? 286 : 276, window.innerWidth - 28)
      const bx = Math.max(bubbleW / 2 + 14, Math.min(cx, window.innerWidth - bubbleW / 2 - 14))
      const by = Math.max(opts?.isPortrait ? 132 : 112, Math.min(topY - 12, window.innerHeight - 130))

      setBubble({
        id: Date.now(),
        text,
        x: bx,
        y: by,
        avatarSrc: opts?.avatarSrc ?? content.ghibli.chibiAvatar,
        isPortrait: opts?.isPortrait,
      })
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current)
      bubbleTimerRef.current = window.setTimeout(() => setBubble(null), opts?.isPortrait ? 3200 : 2500)
    },
    []
  )

  // Drag / swipe steering + background double-tap detection for sticker rain
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (finaleOpen) return
    drag.current = {
      down: true,
      sx: e.clientX,
      sy: e.clientY,
      cx: cam.current.tx,
      cy: cam.current.ty,
      moved: false,
    }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.down) return
    const dx = e.clientX - drag.current.sx
    const dy = e.clientY - drag.current.sy
    if (Math.hypot(dx, dy) > 8) drag.current.moved = true
    const limX = compact ? 220 : 380
    const limY = 220
    cam.current.tx = Math.max(-limX, Math.min(limX, drag.current.cx + dx * 0.85))
    cam.current.ty = Math.max(-limY, Math.min(limY, drag.current.cy + dy * 0.85))
  }
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasTap = drag.current.down && !drag.current.moved
    drag.current.down = false
    if (!wasTap || finaleOpen || reduceMotion) return

    // Only trigger background double-tap when not tapping an interactive button
    const target = e.target as HTMLElement | null
    if (target?.closest('button')) return

    const now = performance.now()
    const prev = lastBgTapRef.current
    if (now - prev.time < 340 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 46) {
      lastBgTapRef.current = { time: 0, x: 0, y: 0 }
      setRainTrigger((n) => n + 1)
      emitSparkles({
        x: e.clientX,
        y: e.clientY,
        count: 10,
        power: 180,
        colors: ['#ffffff', '#ffd166', '#9fc6e6'],
      })
    } else {
      lastBgTapRef.current = { time: now, x: e.clientX, y: e.clientY }
    }
  }

  // Tap sticker: spring bounce 1 -> 1.3 + gentle wiggle + 10 sparkles + optional chat bubble
  const handleStickerTap = (slotIdx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (drag.current.moved) return
    e.stopPropagation()

    const dataIdx = stickerIdxRef.current[slotIdx] ?? slots[slotIdx].stickerIdx
    const item = content.stickers[dataIdx]
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2

    emitSparkles({
      x: cx,
      y: cy,
      count: 10,
      power: 215,
      colors: ['#ffffff', '#ffd166', '#9fc6e6', '#e6e9f2'],
    })

    setBouncingId(slotIdx)
    if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current)
    bounceTimerRef.current = window.setTimeout(() => setBouncingId(null), 540)

    if (!tappedSlotsRef.current.has(slotIdx)) {
      tappedSlotsRef.current.add(slotIdx)
      setTapCount(tappedSlotsRef.current.size)
    }

    // Only ~60% of stickers carry a message; decorative stickers bounce + sparkle silently
    if (item?.message) {
      showBubbleAt(cx, rect.top, item.message)
    }
  }

  const handlePortraitTap = (item: GalaxyPortraitItem, e: React.MouseEvent<HTMLButtonElement>) => {
    if (drag.current.moved) return
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2

    emitSparkles({
      x: cx,
      y: cy,
      count: 10,
      power: 195,
      colors: ['#ffd166', '#ffffff', '#9fc6e6'],
    })

    setTapCount((c) => c + 1)
    showBubbleAt(cx, rect.top, item.message, { avatarSrc: item.src, isPortrait: true })
  }

  const handleGiftTap = useCallback(
    (x: number, y: number, message: string) => {
      setTapCount((c) => c + 1)
      showBubbleAt(x, y - 16, message)
    },
    [showBubbleAt]
  )

  return (
    <section
      className="relative h-[100dvh] w-full overflow-hidden select-none touch-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current.down = false
      }}
      aria-label="Cảnh 3: Thiên hà sticker động và lời chúc Giáng sinh 3D"
    >
      {/* Darker Winter Night Blue Sky (#2b4f95 -> #3a74c0) + Moon, Clouds, Twinkling Stars */}
      <Background variant="dark" showVillage={false} showSnow={false} />
      {/* Fixed Dripping Snow/Icing Top Border */}
      <SnowIcingTop />

      {/* 6-Pointed Sparkling Falling Snowflakes */}
      <SixPointSnowCanvas />

      {/* Fly-by Hero Events (Santa Sleigh + Gift Drop, Shooting Star, Parade/Elf, Balloon) + Rain Pool */}
      <Scene3Events
        paused={finaleOpen || bubble !== null}
        reduceMotion={reduceMotion}
        compact={compact}
        onGiftTap={handleGiftTap}
        rainTrigger={rainTrigger}
      />

      {/* 3D Perspective Galaxy Stage (full-bleed) */}
      <div
        className="absolute inset-0 z-10 overflow-hidden transition-[filter] duration-500"
        style={{
          perspective: '900px',
          perspectiveOrigin: '50% 50%',
          filter: finaleOpen ? 'brightness(0.36) blur(5px)' : 'none',
        }}
      >
        <div className="preserve-3d absolute left-1/2 top-1/2 h-0 w-0">
          {/* 32–38 Pooled Floating Stickers across 3 Depth Layers */}
          {slots.map((slot, idx) => {
            const initialItem = content.stickers[slot.stickerIdx]
            const isBouncing = bouncingId === idx
            return (
              <button
                key={slot.id}
                ref={(el) => {
                  stickerEls.current[idx] = el
                }}
                type="button"
                data-sticker-slot={idx}
                data-layer={slot.layer}
                data-has-message={initialItem.message ? 'true' : 'false'}
                onClick={(e) => handleStickerTap(idx, e)}
                style={{
                  width: slot.baseSize,
                  height: slot.baseSize,
                  marginLeft: -slot.baseSize / 2,
                  marginTop: -slot.baseSize / 2,
                  willChange: 'transform, opacity',
                }}
                className="group absolute left-0 top-0 flex cursor-pointer items-center justify-center rounded-full focus-visible:outline-gold"
                aria-label={
                  initialItem.message
                    ? `${initialItem.alt}: ${initialItem.message}`
                    : initialItem.alt
                }
              >
                <motion.img
                  ref={(el) => {
                    stickerImgs.current[idx] = el
                  }}
                  src={initialItem.staticSrc}
                  alt={initialItem.alt}
                  data-animated="false"
                  draggable={false}
                  loading="lazy"
                  animate={
                    isBouncing
                      ? reduceMotion
                        ? { scale: [1, 1.15, 1] }
                        : { scale: [1, 1.32, 1], rotate: [0, -9, 8, -4, 0] }
                      : { scale: 1, rotate: 0 }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0.12 }
                      : { type: 'spring', stiffness: 460, damping: 14 }
                  }
                  style={{
                    filter: liteMode ? STICKER_MOBILE_FILTER : STICKER_OUTLINE_FILTER,
                  }}
                  className="pointer-events-none h-full w-full object-contain"
                />
              </button>
            )
          })}

          {/* 10 Floating Ghibli / Illustration Portrait Cards */}
          {portraits.map((item, idx) => (
            <button
              key={`ghibli-${item.id}`}
              ref={(el) => {
                portraitEls.current[idx] = el
              }}
              type="button"
              data-ghibli-card={item.id}
              onClick={(e) => handlePortraitTap(item, e)}
              style={{
                width: item.width,
                height: item.height,
                marginLeft: -item.width / 2,
                marginTop: -item.height / 2,
                willChange: 'transform, opacity',
                boxShadow: '0 10px 26px rgba(14, 31, 69, 0.45)',
              }}
              className="group absolute left-0 top-0 overflow-hidden rounded-[14px] border border-white/60 bg-white/15 p-1 backdrop-blur-[2px] transition-transform duration-200 hover:scale-105 focus-visible:outline-white"
              aria-label={`${item.title}: ${item.message}`}
            >
              <img
                src={item.src}
                alt={item.title}
                draggable={false}
                loading="lazy"
                className="pointer-events-none h-full w-full rounded-[10px] object-cover object-top"
              />
            </button>
          ))}

          {/* 12 Floating Vietnamese Wishes */}
          {phrases.map((item, idx) => (
            <div
              key={`phrase-${item.id}`}
              ref={(el) => {
                phraseEls.current[idx] = el
              }}
              style={{
                fontSize: item.fontSize,
                willChange: 'transform, opacity',
              }}
              className="pointer-events-none absolute left-0 top-0 whitespace-nowrap font-hand font-bold tracking-wide text-white"
            >
              {item.text}
            </div>
          ))}
        </div>
      </div>

      {/* Subtle interaction hint below top icing */}
      <div className="pointer-events-none fixed inset-x-0 top-[64px] z-30 flex justify-center px-4 sm:top-[68px]">
        <p className="chip max-w-[332px] text-center text-[11px] leading-snug sm:max-w-none sm:text-xs">
          {content.scene3.hint}
        </p>
      </div>

      {/* Single Floating White-Glass Chat Speech Bubble with Chibi / Portrait avatar */}
      <AnimatePresence>
        {bubble && !finaleOpen && (
          <div
            key={bubble.id}
            className="pointer-events-none fixed z-50 w-max max-w-[288px] -translate-x-1/2 -translate-y-full"
            style={{ left: bubble.x, top: bubble.y }}
            role="status"
            aria-live="polite"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.72, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: -6 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="glass-bubble relative flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left font-body text-xs font-semibold leading-snug sm:text-sm"
            >
              {bubble.avatarSrc && (
                <img
                  src={bubble.avatarSrc}
                  alt=""
                  aria-hidden="true"
                  className={
                    bubble.isPortrait
                      ? 'h-14 w-11 shrink-0 rounded-lg border border-navy/15 object-cover object-top shadow-sm'
                      : 'h-10 w-10 shrink-0 rounded-full border-2 border-gold/80 object-cover object-top shadow-sm'
                  }
                />
              )}
              <span>{bubble.text}</span>
              <span
                className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45"
                style={{
                  background: 'var(--glass-white)',
                  borderRight: '1.5px solid var(--glass-border)',
                  borderBottom: '1.5px solid var(--glass-border)',
                }}
                aria-hidden="true"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Finale Trigger Pill ("Một điều nữa 💌" — flies to center and auto-clicks to open form) + Noto Credit */}
      <AnimatePresence>
        {showFinaleTrigger && !finaleOpen && (
          <motion.div
            className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4"
            initial={{ bottom: 'calc(max(0.65rem, var(--safe-bottom)) + 24px)', opacity: 0 }}
            animate={
              autoSequence === 'idle'
                ? {
                    bottom: 'calc(max(0.65rem, var(--safe-bottom)) + 24px)',
                    opacity: 1,
                  }
                : {
                    bottom: '50%',
                    y: '50%',
                    opacity: 1,
                  }
            }
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{
              duration: autoSequence === 'idle' ? 0.55 : 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div className="relative inline-flex items-center justify-center">
              {/* Auto-click expanding ripple ring */}
              {autoSequence === 'clicking' && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-pill border-2 border-gold"
                  initial={{ scale: 0.95, opacity: 0.95 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 0.58, ease: 'easeOut' }}
                />
              )}

              <motion.button
                type="button"
                onClick={openFinaleNow}
                className="btn-ghost pointer-events-auto relative min-h-[48px] px-6 font-body text-sm font-semibold text-white sm:text-base"
                style={{
                  background: 'var(--glass-dark)',
                  boxShadow:
                    autoSequence === 'idle'
                      ? 'var(--shadow-soft), 0 0 22px rgba(207, 230, 255, 0.35)'
                      : 'var(--shadow-soft), 0 0 36px rgba(255, 209, 102, 0.55)',
                  borderColor:
                    autoSequence === 'idle' ? undefined : 'rgba(255, 209, 102, 0.78)',
                }}
                animate={
                  autoSequence === 'clicking'
                    ? { scale: [1.14, 0.88, 1.06], y: [0, 2, 0] }
                    : autoSequence === 'flying'
                      ? { scale: 1.14, y: 0 }
                      : { scale: 1, y: 0 }
                }
                transition={{
                  duration: autoSequence === 'clicking' ? 0.48 : 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {content.finale.triggerButton}
              </motion.button>

              {/* Simulated tap indicator during auto-click */}
              {autoSequence === 'clicking' && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 -right-2 text-2xl drop-shadow-md"
                  initial={{ opacity: 0, scale: 1.3, x: 10, y: 10 }}
                  animate={{ opacity: [0, 1, 1, 0], scale: [1.2, 0.88, 0.95, 0.85], x: 0, y: 0 }}
                  transition={{ duration: 0.62, ease: 'easeOut' }}
                >
                  👆
                </motion.span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {content.stickerCredit && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.65rem,var(--safe-bottom))+4px)] z-40 flex justify-center px-4">
          <p className="text-center text-[10px] text-textSoft drop-shadow-sm">
            {content.stickerCredit}
          </p>
        </div>
      )}

      {/* Finale Overlay Modal */}
      <FinaleOverlay open={finaleOpen} onClose={() => setFinaleOpen(false)} />
    </section>
  )
}
