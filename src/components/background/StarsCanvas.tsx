import { useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { areaFactor } from '../../lib/device'
import { onAddStar } from '../../lib/events'
import { pointer, tickPointer } from '../../lib/pointer'
import { glowSprite, sparkleSprite } from '../../lib/sprites'

interface Star {
  x: number // 0..1
  y: number // 0..1
  r: number
  phase: number
  speed: number
  color: string
  depth: number
  wish?: number // birth time for wish stars
}

const COLORS = ['#ffffff', '#e0f2fe', '#fff4d6', '#c4b5fd', '#ffffff']

export default function StarsCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduceMotion } = useApp()
  const reduceRef = useRef(reduceMotion)
  reduceRef.current = reduceMotion

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let w = 0
    let h = 0
    let dpr = 1
    let stars: Star[] = []
    const wishes: Star[] = []
    let raf = 0
    let running = false

    const build = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(170 * areaFactor())
      stars = Array.from({ length: n }, () => ({
        x: Math.random(),
        y: Math.pow(Math.random(), 1.3) * 0.95,
        r: Math.random() < 0.08 ? 1.6 + Math.random() * 1.2 : 0.4 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 2.2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        depth: 0.2 + Math.random() * 0.8,
      }))
    }

    const draw = (t: number) => {
      tickPointer(t)
      const time = t / 1000
      ctx.clearRect(0, 0, w, h)
      const px = pointer.sx * 12
      const py = pointer.sy * 8
      ctx.globalCompositeOperation = 'lighter'
      for (const s of stars) {
        const tw = reduceRef.current ? 0.8 : 0.55 + 0.45 * Math.sin(time * s.speed + s.phase)
        const x = s.x * w + px * s.depth
        const y = s.y * h + py * s.depth
        if (s.r > 1.5) {
          const size = s.r * 7 * (0.7 + tw * 0.5)
          ctx.globalAlpha = tw
          ctx.drawImage(sparkleSprite(s.color, 48), x - size / 2, y - size / 2, size, size)
        } else {
          ctx.globalAlpha = tw * 0.9
          ctx.fillStyle = s.color
          ctx.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r)
        }
      }
      // wish stars: golden, a bit bigger, with a birth flash
      for (const s of wishes) {
        const age = time - (s.wish ?? 0)
        const flash = age < 1.6 ? 1 + (1.6 - age) * 2.2 : 1
        const tw = reduceRef.current ? 0.9 : 0.7 + 0.3 * Math.sin(time * s.speed + s.phase)
        const size = 16 * flash * (0.8 + 0.3 * tw)
        const x = s.x * w + px * s.depth
        const y = s.y * h + py * s.depth
        ctx.globalAlpha = Math.min(1, tw)
        ctx.drawImage(glowSprite('#ffd166', 32, 0.3), x - size, y - size, size * 2, size * 2)
        ctx.drawImage(sparkleSprite('#ffd166', 48), x - size / 2, y - size / 2, size, size)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = (t: number) => {
      draw(t)
      if (reduceRef.current) {
        running = false
        return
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

    build()
    start()
    const onResize = () => {
      build()
      if (!running) draw(performance.now())
    }
    const onVis = () => (document.hidden ? stop() : start())
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    const offStar = onAddStar(({ x, y }) => {
      wishes.push({
        x: x / w,
        y: y / h,
        r: 2,
        phase: Math.random() * 6,
        speed: 1 + Math.random(),
        color: '#ffd166',
        depth: 0.4,
        wish: performance.now() / 1000,
      })
      if (wishes.length > 40) wishes.shift()
      if (reduceRef.current) draw(performance.now())
      else start()
    })
    return () => {
      stop()
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
      offStar()
    }
  }, [reduceMotion])

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}
