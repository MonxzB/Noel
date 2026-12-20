import { useEffect, useRef, useState } from 'react'
import { content } from '../../content'
import { emitSparkles } from '../../lib/events'

export interface Scene3EventsProps {
  /** Pause scheduling & motion when chat bubble, Finale modal, or hidden tab is active. */
  paused: boolean
  reduceMotion: boolean
  compact: boolean
  /** Called when the user taps the dropped gift box from Santa's sleigh. */
  onGiftTap: (x: number, y: number, message: string) => void
  /** Incrementing counter triggered on background double-tap to launch pooled sticker rain. */
  rainTrigger: number
}

type MajorKind = 'sleigh' | 'parade' | 'elf' | 'balloon'

interface MajorState {
  kind: MajorKind
  elapsed: number
  duration: number
  dir: 1 | -1
  scale: number
  baseY: number
  arcH: number
  startX: number
  heroSrc: string
  heroAlt: string
  giftDropAt: number
  giftDropped: boolean
  peekSide: 'bottom-left' | 'bottom-right'
}

interface GiftState {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  age: number
  maxAge: number
  swayPhase: number
}

interface StarState {
  active: boolean
  elapsed: number
  duration: number
  x0: number
  y0: number
  dx: number
  dy: number
  angleDeg: number
}

interface RainDrop {
  active: boolean
  x: number
  y: number
  vy: number
  vx: number
  rot: number
  vrot: number
  size: number
  age: number
  maxAge: number
  delay: number
  swayPhase: number
}

const RAIN_POOL_SIZE = 20
const HERO_SHADOW = 'drop-shadow(0 10px 18px rgba(14, 31, 69, 0.42))'

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min)
}

export default function Scene3Events({
  paused,
  reduceMotion,
  compact,
  onGiftTap,
  rainTrigger,
}: Scene3EventsProps) {
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const rmRef = useRef(reduceMotion)
  rmRef.current = reduceMotion
  const compactRef = useRef(compact)
  compactRef.current = compact
  const onGiftTapRef = useRef(onGiftTap)
  onGiftTapRef.current = onGiftTap

  // Active major event UI state (only 1 major event rendered at a time)
  const [majorRender, setMajorRender] = useState<{
    kind: MajorKind
    src: string
    alt: string
  } | null>(null)
  const [giftVisible, setGiftVisible] = useState(false)

  // Direct DOM refs for 60fps transform updates (zero React re-renders per frame)
  const majorElRef = useRef<HTMLDivElement | null>(null)
  const giftElRef = useRef<HTMLButtonElement | null>(null)
  const starElRef = useRef<HTMLDivElement | null>(null)
  const rainElsRef = useRef<(HTMLImageElement | null)[]>([])

  // Mutable animation states (pooled, GC-free)
  const majorRef = useRef<MajorState | null>(null)
  const giftRef = useRef<GiftState>({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 68,
    age: 0,
    maxAge: 5.2,
    swayPhase: 0,
  })
  const starRef = useRef<StarState>({
    active: false,
    elapsed: 0,
    duration: 0.9,
    x0: 0,
    y0: 0,
    dx: 0,
    dy: 0,
    angleDeg: 25,
  })
  const trailAccumRef = useRef(0)

  // Event countdowns (ms remaining) — seeded so user sees magic early, then uses content.ts intervals
  const evCfg = content.scene3.events
  const timersRef = useRef({
    sleigh: 5200,
    shootingStar: 3400,
    parade: 11500,
    balloon: 19500,
  })

  // Pooled 20 rain drops triggered on background double-tap
  const rainPoolRef = useRef<RainDrop[]>(
    Array.from({ length: RAIN_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: -120,
      vy: 300,
      vx: 0,
      rot: 0,
      vrot: 0,
      size: 56,
      age: 0,
      maxAge: 2.1,
      delay: 0,
      swayPhase: 0,
    }))
  )
  const rainInitRef = useRef(0)

  // Launch 20 pooled stickers when background is double-tapped
  useEffect(() => {
    if (rainTrigger <= 0 || rainTrigger === rainInitRef.current) return
    rainInitRef.current = rainTrigger
    if (rmRef.current || pausedRef.current) return

    const w = window.innerWidth
    const h = window.innerHeight
    const pool = rainPoolRef.current
    const list = content.stickers
    const isMob = compactRef.current

    for (let i = 0; i < RAIN_POOL_SIZE; i++) {
      const drop = pool[i]
      const pick = list[(i * 7 + Math.floor(Math.random() * list.length)) % list.length]
      const imgEl = rainElsRef.current[i]
      if (imgEl) {
        imgEl.src = pick.staticSrc
        imgEl.alt = ''
      }
      const size = isMob ? randRange(40, 62) : randRange(48, 76)
      drop.active = true
      drop.x = randRange(24, Math.max(48, w - 24))
      drop.y = -size - randRange(0, 90)
      drop.vy = (h + size * 2) / randRange(1.55, 2.05)
      drop.vx = randRange(-28, 28)
      drop.rot = randRange(-25, 25)
      drop.vrot = randRange(-95, 95)
      drop.size = size
      drop.age = 0
      drop.maxAge = randRange(1.85, 2.25)
      drop.delay = randRange(0, 0.32)
      drop.swayPhase = Math.random() * Math.PI * 2
    }
  }, [rainTrigger])

  // Clear active events immediately if reduceMotion turns on
  useEffect(() => {
    if (!reduceMotion) return
    majorRef.current = null
    setMajorRender(null)
    giftRef.current.active = false
    setGiftVisible(false)
    starRef.current.active = false
    if (starElRef.current) starElRef.current.style.opacity = '0'
    for (let i = 0; i < RAIN_POOL_SIZE; i++) {
      rainPoolRef.current[i].active = false
      const el = rainElsRef.current[i]
      if (el) el.style.opacity = '0'
    }
  }, [reduceMotion])

  // Unified 60fps animation & scheduler loop for all Scene 3 fly-by events + rain pool
  useEffect(() => {
    let raf = 0
    let last = 0
    let running = false

    const startMajorEvent = (kind: MajorKind) => {
      const w = window.innerWidth
      const h = window.innerHeight
      const isMob = compactRef.current
      const heroes = content.scene3.heroes

      if (kind === 'sleigh') {
        const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1
        const scale = isMob ? randRange(0.52, 0.86) : randRange(0.55, 1.18)
        const state: MajorState = {
          kind: 'sleigh',
          elapsed: 0,
          duration: randRange(6.2, 7.8),
          dir,
          scale,
          baseY: randRange(h * 0.2, h * 0.42),
          arcH: randRange(h * 0.08, h * 0.16),
          startX: 0,
          heroSrc: heroes.sleigh,
          heroAlt: 'Xe tuần lộc ông già Noel',
          giftDropAt: randRange(0.4, 0.56),
          giftDropped: false,
          peekSide: 'bottom-left',
        }
        majorRef.current = state
        setMajorRender({ kind: 'sleigh', src: state.heroSrc, alt: state.heroAlt })
        timersRef.current.sleigh = randRange(evCfg.sleighIntervalMs[0], evCfg.sleighIntervalMs[1])
        return
      }

      if (kind === 'parade') {
        const isElf = Math.random() < 0.28
        if (isElf) {
          const side = Math.random() < 0.5 ? 'bottom-left' : 'bottom-right'
          const state: MajorState = {
            kind: 'elf',
            elapsed: 0,
            duration: 3.8,
            dir: side === 'bottom-left' ? 1 : -1,
            scale: isMob ? 0.78 : 1,
            baseY: h,
            arcH: 0,
            startX: side === 'bottom-left' ? randRange(18, 46) : w - randRange(18, 46),
            heroSrc: heroes.elf,
            heroAlt: 'Chú lùn vác túi quà',
            giftDropAt: 2,
            giftDropped: true,
            peekSide: side,
          }
          majorRef.current = state
          setMajorRender({ kind: 'elf', src: state.heroSrc, alt: state.heroAlt })
        } else {
          const walkers = [
            { src: heroes.penguin, alt: 'Chim cánh cụt trượt tuyết' },
            { src: heroes.bear, alt: 'Gấu trắng ôm quà' },
            { src: heroes.gingerbread, alt: 'Bánh gừng cưỡi kẹo gậy' },
          ]
          const pick = walkers[Math.floor(Math.random() * walkers.length)]
          const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1
          const state: MajorState = {
            kind: 'parade',
            elapsed: 0,
            duration: randRange(7.5, 9.2),
            dir,
            scale: isMob ? 0.78 : 1,
            baseY: h - (isMob ? 112 : 128),
            arcH: 0,
            startX: 0,
            heroSrc: pick.src,
            heroAlt: pick.alt,
            giftDropAt: 2,
            giftDropped: true,
            peekSide: 'bottom-left',
          }
          majorRef.current = state
          setMajorRender({ kind: 'parade', src: state.heroSrc, alt: state.heroAlt })
        }
        timersRef.current.parade = randRange(evCfg.paradeIntervalMs[0], evCfg.paradeIntervalMs[1])
        return
      }

      if (kind === 'balloon') {
        const state: MajorState = {
          kind: 'balloon',
          elapsed: 0,
          duration: randRange(10.5, 12.5),
          dir: 1,
          scale: isMob ? randRange(0.72, 0.92) : randRange(0.85, 1.12),
          baseY: 0,
          arcH: 0,
          startX: randRange(w * 0.16, w * 0.84),
          heroSrc: heroes.balloon,
          heroAlt: 'Khinh khí cầu hộp quà',
          giftDropAt: 2,
          giftDropped: true,
          peekSide: 'bottom-left',
        }
        majorRef.current = state
        setMajorRender({ kind: 'balloon', src: state.heroSrc, alt: state.heroAlt })
        timersRef.current.balloon = randRange(evCfg.balloonIntervalMs[0], evCfg.balloonIntervalMs[1])
      }
    }

    const startShootingStar = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      const fromLeft = Math.random() < 0.55
      const x0 = fromLeft ? randRange(w * 0.05, w * 0.45) : randRange(w * 0.55, w * 0.95)
      const y0 = randRange(h * 0.07, h * 0.28)
      const dx = (fromLeft ? 1 : -1) * randRange(w * 0.36, w * 0.62)
      const dy = randRange(h * 0.18, h * 0.34)
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
      starRef.current = {
        active: true,
        elapsed: 0,
        duration: randRange(0.75, 1.05),
        x0,
        y0,
        dx,
        dy,
        angleDeg,
      }
      timersRef.current.shootingStar = randRange(
        evCfg.shootingStarIntervalMs[0],
        evCfg.shootingStarIntervalMs[1]
      )
    }

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      const dtMs = dt * 1000

      if (!rmRef.current && !pausedRef.current) {
        const w = window.innerWidth
        const h = window.innerHeight
        const isMob = compactRef.current

        // 1. Tick scheduler countdowns (only 1 major event active at once)
        const tm = timersRef.current
        tm.shootingStar -= dtMs
        if (tm.shootingStar <= 0 && !starRef.current.active) {
          startShootingStar()
        }

        if (!majorRef.current) {
          tm.sleigh -= dtMs
          tm.parade -= dtMs
          tm.balloon -= dtMs

          if (tm.sleigh <= 0) {
            startMajorEvent('sleigh')
          } else if (tm.parade <= 0) {
            startMajorEvent('parade')
          } else if (tm.balloon <= 0) {
            startMajorEvent('balloon')
          }
        }

        // 2. Update Shooting Star
        const st = starRef.current
        const stEl = starElRef.current
        if (st.active && stEl) {
          st.elapsed += dt
          const p = st.elapsed / st.duration
          if (p >= 1) {
            st.active = false
            stEl.style.opacity = '0'
          } else {
            const ease = 1 - Math.pow(1 - p, 2)
            const x = st.x0 + st.dx * ease
            const y = st.y0 + st.dy * ease
            const alpha = p < 0.18 ? p / 0.18 : p > 0.7 ? (1 - p) / 0.3 : 1
            stEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${st.angleDeg.toFixed(1)}deg)`
            stEl.style.opacity = Math.max(0, Math.min(1, alpha)).toFixed(3)
          }
        }

        // 3. Update active Major Fly-by Event
        const mj = majorRef.current
        const mjEl = majorElRef.current
        if (mj) {
          mj.elapsed += dt
          const p = mj.elapsed / mj.duration
          if (p >= 1) {
            majorRef.current = null
            setMajorRender(null)
          } else if (mjEl) {
            if (mj.kind === 'sleigh') {
              const spriteW = (isMob ? 230 : 340) * mj.scale
              const xStart = mj.dir === 1 ? -spriteW : w + spriteW
              const xEnd = mj.dir === 1 ? w + spriteW : -spriteW
              const x = xStart + (xEnd - xStart) * p
              const arc = Math.sin(p * Math.PI) * mj.arcH
              const bob = Math.sin(mj.elapsed * 5.2) * 6
              const y = mj.baseY - arc + bob
              const slopeTilt = -Math.cos(p * Math.PI) * 4 * mj.dir
              const gentleTilt = slopeTilt + Math.sin(mj.elapsed * 3.8) * 2.2
              const flip = mj.dir === -1 ? -1 : 1

              mjEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${gentleTilt.toFixed(2)}deg) scale(${(mj.scale * flip).toFixed(3)}, ${mj.scale.toFixed(3)})`
              mjEl.style.opacity = '1'

              // Emit golden sparkle trail behind sleigh
              trailAccumRef.current += dtMs
              if (trailAccumRef.current >= 145) {
                trailAccumRef.current = 0
                const tailX = x - mj.dir * spriteW * 0.34
                const tailY = y + 8 * mj.scale
                if (tailX > -20 && tailX < w + 20) {
                  emitSparkles({
                    x: tailX,
                    y: tailY,
                    count: 3,
                    power: 75,
                    colors: ['#ffd166', '#fff5cc', '#ffffff'],
                  })
                }
              }

              // Drop falling gift box mid-arc
              if (!mj.giftDropped && p >= mj.giftDropAt && !giftRef.current.active) {
                mj.giftDropped = true
                const gx = Math.max(60, Math.min(w - 60, x))
                const gy = Math.max(84, y + 26 * mj.scale)
                giftRef.current = {
                  active: true,
                  x: gx,
                  y: gy,
                  vx: mj.dir * 16,
                  vy: isMob ? 64 : 74,
                  age: 0,
                  maxAge: 5.4,
                  swayPhase: Math.random() * Math.PI * 2,
                }
                setGiftVisible(true)
              }
            } else if (mj.kind === 'parade') {
              const spriteW = (isMob ? 128 : 176) * mj.scale
              const xStart = mj.dir === 1 ? -spriteW : w + spriteW
              const xEnd = mj.dir === 1 ? w + spriteW : -spriteW
              const x = xStart + (xEnd - xStart) * p
              const step = Math.abs(Math.sin(mj.elapsed * 6.5)) * 12
              const y = mj.baseY - step
              const rock = Math.sin(mj.elapsed * 6.5) * 4.5
              const flip = mj.dir === -1 ? -1 : 1

              mjEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rock.toFixed(2)}deg) scale(${(mj.scale * flip).toFixed(3)}, ${mj.scale.toFixed(3)})`
              mjEl.style.opacity = '1'
            } else if (mj.kind === 'elf') {
              // Smooth peek up -> hold with curious wiggle -> duck back down
              let lift = 0
              if (p < 0.22) {
                const k = p / 0.22
                lift = 1 - Math.pow(1 - k, 3)
              } else if (p < 0.78) {
                lift = 1
              } else {
                const k = (p - 0.78) / 0.22
                lift = 1 - k * k
              }
              const peekH = isMob ? 115 : 150
              const x = mj.peekSide === 'bottom-left' ? (isMob ? 64 : 96) : w - (isMob ? 64 : 96)
              const y = h + 60 - lift * (peekH + 26)
              const wiggle = Math.sin(mj.elapsed * 5.2) * 5 * lift
              const flip = mj.peekSide === 'bottom-right' ? -1 : 1

              mjEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${wiggle.toFixed(2)}deg) scale(${(mj.scale * flip).toFixed(3)}, ${mj.scale.toFixed(3)})`
              mjEl.style.opacity = '1'
            } else if (mj.kind === 'balloon') {
              const spriteH = (isMob ? 165 : 225) * mj.scale
              const yStart = h + spriteH * 0.7
              const yEnd = -spriteH * 0.7
              const y = yStart + (yEnd - yStart) * p
              const swayX = Math.sin(mj.elapsed * 1.35) * (isMob ? 22 : 34)
              const x = mj.startX + swayX
              const tilt = Math.cos(mj.elapsed * 1.35) * 4.5

              mjEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(2)}deg) scale(${mj.scale.toFixed(3)})`
              mjEl.style.opacity = '1'
            }
          }
        }

        // 4. Update falling Gift Box (dropped from sleigh)
        const g = giftRef.current
        const gEl = giftElRef.current
        if (g.active) {
          g.age += dt
          g.y += g.vy * dt
          g.x += (g.vx + Math.sin(g.age * 3.1 + g.swayPhase) * 28) * dt
          g.vx *= 0.985
          const p = g.age / g.maxAge
          if (p >= 1 || g.y > h - 52) {
            g.active = false
            setGiftVisible(false)
          } else if (gEl) {
            const fadeIn = Math.min(1, g.age / 0.25)
            const fadeOut = p > 0.72 ? (1 - p) / 0.28 : 1
            const rot = Math.sin(g.age * 3.6 + g.swayPhase) * 12
            gEl.style.transform = `translate3d(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot.toFixed(1)}deg)`
            gEl.style.opacity = Math.max(0, Math.min(1, fadeIn * fadeOut)).toFixed(3)
          }
        }

        // 5. Update 20 Pooled Rain Stickers
        const pool = rainPoolRef.current
        for (let i = 0; i < RAIN_POOL_SIZE; i++) {
          const drop = pool[i]
          const el = rainElsRef.current[i]
          if (!drop.active || !el) continue
          if (drop.delay > 0) {
            drop.delay -= dt
            el.style.opacity = '0'
            continue
          }
          drop.age += dt
          const p = drop.age / drop.maxAge
          if (p >= 1) {
            drop.active = false
            el.style.opacity = '0'
            continue
          }
          drop.y += drop.vy * dt
          drop.x += (drop.vx + Math.sin(drop.age * 4.5 + drop.swayPhase) * 24) * dt
          drop.rot += drop.vrot * dt
          const alpha = p < 0.1 ? p / 0.1 : p > 0.72 ? (1 - p) / 0.28 : 1
          el.style.width = `${drop.size}px`
          el.style.height = `${drop.size}px`
          el.style.transform = `translate3d(${drop.x.toFixed(1)}px, ${drop.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${drop.rot.toFixed(1)}deg)`
          el.style.opacity = Math.max(0, Math.min(1, alpha)).toFixed(3)
        }
      }
    }

    const loop = (t: number) => {
      tick(t)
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

    start()
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [evCfg])

  const handleGiftClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    const g = giftRef.current
    if (!g.active) return
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2

    g.active = false
    setGiftVisible(false)

    emitSparkles({
      x: cx,
      y: cy,
      count: 14,
      power: 240,
      colors: ['#ffd166', '#ffffff', '#9fc6e6', '#e6e9f2'],
    })

    const msgs = content.giftMessages
    const msg = msgs[Math.floor(Math.random() * msgs.length)]
    onGiftTapRef.current(cx, cy, msg)
  }

  return (
    <>
      {/* Shooting Star Streak */}
      <div
        ref={starElRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[14] opacity-0"
        style={{ willChange: 'transform, opacity' }}
      >
        <div
          className="relative h-[3px] w-[140px] rounded-full sm:w-[190px]"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(207,230,255,0.7) 58%, #ffffff 100%)',
            boxShadow: '0 0 14px rgba(230, 233, 242, 0.95)',
          }}
        >
          <span
            className="absolute -right-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-white"
            style={{ boxShadow: '0 0 14px 4px rgba(207, 230, 255, 0.95)' }}
          />
        </div>
      </div>

      {/* Single Active Major Fly-by Hero Sticker (Sleigh / Parade / Elf / Balloon) */}
      {majorRender && !reduceMotion && (
        <div
          ref={majorElRef}
          data-flyby-event={majorRender.kind}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[16] opacity-0"
          style={{ willChange: 'transform, opacity' }}
        >
          <img
            src={majorRender.src}
            alt={majorRender.alt}
            draggable={false}
            style={{ filter: HERO_SHADOW }}
            className={
              majorRender.kind === 'sleigh'
                ? 'h-auto w-[230px] max-w-none select-none sm:w-[340px]'
                : majorRender.kind === 'balloon'
                  ? 'h-auto w-[140px] max-w-none select-none sm:w-[190px]'
                  : 'h-auto w-[128px] max-w-none select-none sm:w-[170px]'
            }
          />
        </div>
      )}

      {/* Tappable Falling Gift Box dropped from Santa's Sleigh */}
      {giftVisible && !reduceMotion && (
        <button
          ref={giftElRef}
          type="button"
          data-sleigh-gift="true"
          onClick={handleGiftClick}
          onPointerDown={(e) => e.stopPropagation()}
          style={{ willChange: 'transform, opacity' }}
          className="fixed left-0 top-0 z-[35] flex h-14 w-14 cursor-pointer items-center justify-center rounded-full opacity-0 transition-transform active:scale-125 focus-visible:outline-gold sm:h-16 sm:w-16"
          aria-label="Mở hộp quà ông già Noel thả xuống"
        >
          <img
            src="/stickers/1f381.static.webp"
            alt="Hộp quà rơi"
            draggable={false}
            className="pointer-events-none h-11 w-11 object-contain sm:h-12 sm:w-12"
            style={{
              filter:
                'drop-shadow(0 0 10px rgba(255, 209, 102, 0.95)) drop-shadow(0 6px 12px rgba(14, 31, 69, 0.48))',
            }}
          />
        </button>
      )}

      {/* Pre-allocated Pool of 20 Rain Stickers (double-tap background) */}
      <div className="pointer-events-none fixed inset-0 z-[25] overflow-hidden" aria-hidden="true">
        {Array.from({ length: RAIN_POOL_SIZE }, (_, i) => (
          <img
            key={`rain-${i}`}
            ref={(el) => {
              rainElsRef.current[i] = el
            }}
            src={content.stickers[i % content.stickers.length].staticSrc}
            alt=""
            draggable={false}
            data-rain-drop="true"
            className="fixed left-0 top-0 select-none object-contain opacity-0"
            style={{
              width: 52,
              height: 52,
              willChange: 'transform, opacity',
              filter: 'drop-shadow(0 5px 10px rgba(14, 31, 69, 0.38))',
            }}
          />
        ))}
      </div>
    </>
  )
}
