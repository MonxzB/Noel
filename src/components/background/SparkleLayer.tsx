import { useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { onSparkles } from '../../lib/events'
import { glowSprite, sparkleSprite } from '../../lib/sprites'

interface P {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
  star: boolean
  rot: number
}

const DEFAULT = ['#ffd166', '#e6e9f2', '#ffffff', '#9fc6e6', '#2f8a9a']

/** Tap/click sparkle bursts + desktop cursor sparkle trail. */
export default function SparkleLayer() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduceMotion } = useApp()
  const rm = useRef(reduceMotion)
  rm.current = reduceMotion

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let w = 0
    let h = 0
    const ps: P[] = []
    let raf = 0
    let running = false
    let last = 0
    let lx = -999
    let ly = -999
    const fine = window.matchMedia?.('(pointer: fine)').matches ?? false

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const add = (x: number, y: number, n: number, power: number, colors = DEFAULT) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const s = (0.4 + Math.random()) * power
        ps.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - power * 0.3,
          life: 0,
          max: 0.6 + Math.random() * 0.7,
          size: 8 + Math.random() * 14,
          color: colors[Math.floor(Math.random() * colors.length)],
          star: Math.random() < 0.6,
          rot: Math.random() * Math.PI,
        })
      }
      if (ps.length > 400) ps.splice(0, ps.length - 400)
      start()
    }

    const frame = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]
        p.life += dt
        if (p.life >= p.max) {
          ps.splice(i, 1)
          continue
        }
        p.vy += 160 * dt
        p.vx *= 0.97
        p.vy *= 0.97
        p.x += p.vx * dt
        p.y += p.vy * dt
        const k = 1 - p.life / p.max
        const s = p.size * (0.4 + k * 0.6)
        ctx.globalAlpha = k
        const img = p.star ? sparkleSprite(p.color, 48) : glowSprite(p.color, 32, 0.3)
        ctx.drawImage(img, p.x - s / 2, p.y - s / 2, s, s)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = (t: number) => {
      frame(t)
      if (ps.length === 0) {
        running = false
        ctx.clearRect(0, 0, w, h)
        return
      }
      raf = requestAnimationFrame(loop)
    }
    function start() {
      if (running || document.hidden) return
      running = true
      last = 0
      raf = requestAnimationFrame(loop)
    }

    const onDown = (e: PointerEvent) => add(e.clientX, e.clientY, rm.current ? 5 : 14, 220)
    const onMove = (e: PointerEvent) => {
      if (!fine || rm.current || e.pointerType !== 'mouse') return
      const d = Math.hypot(e.clientX - lx, e.clientY - ly)
      if (d < 14) return
      lx = e.clientX
      ly = e.clientY
      add(e.clientX, e.clientY, 1, 40)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    const off = onSparkles(({ x, y, count, colors, power }) => add(x, y, rm.current ? Math.ceil((count ?? 20) / 3) : count ?? 20, power ?? 260, colors))
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      off()
    }
  }, [])

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[95] h-full w-full" aria-hidden="true" />
}
