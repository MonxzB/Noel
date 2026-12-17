import { useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { areaFactor } from '../../lib/device'
import { pointer, tickPointer } from '../../lib/pointer'
import { glowSprite } from '../../lib/sprites'

interface Flake {
  x: number
  y: number
  r: number
  vy: number
  sway: number
  phase: number
  layer: number
}

const LAYERS = [
  { depth: 0.25, r: [0.6, 1.3], vy: [14, 26], alpha: 0.45, share: 0.52 },
  { depth: 0.6, r: [1.2, 2.2], vy: [26, 46], alpha: 0.7, share: 0.33 },
  { depth: 1, r: [2.2, 3.6], vy: [46, 76], alpha: 0.9, share: 0.15 },
]
const COL = 6

/** Multi-layer parallax snow + light accumulation at the bottom of the screen. */
export default function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduceMotion, snowBoost } = useApp()
  const cfg = useRef({ reduceMotion, snowBoost })
  cfg.current = { reduceMotion, snowBoost }

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let w = 0
    let h = 0
    let flakes: Flake[] = []
    let piles = new Float32Array(0)
    let raf = 0
    let last = 0
    let running = false
    let lastScroll = window.scrollY
    const sprite = glowSprite('#ffffff', 32, 0.45)

    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const spawn = (f: Partial<Flake>, top = false): Flake => {
      const layer = f.layer ?? 0
      const L = LAYERS[layer]
      return {
        x: Math.random() * (w + 60) - 30,
        y: top ? -10 - Math.random() * 40 : Math.random() * h,
        r: rand(L.r[0], L.r[1]),
        vy: rand(L.vy[0], L.vy[1]),
        sway: rand(6, 22) * L.depth,
        phase: Math.random() * Math.PI * 2,
        layer,
      }
    }

    const targetCount = () => {
      const { reduceMotion: rm, snowBoost: b } = cfg.current
      const base = rm ? 50 : 230
      return Math.round(base * areaFactor() * b)
    }

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const cols = Math.ceil(w / COL) + 2
      const next = new Float32Array(cols)
      for (let i = 0; i < cols; i++) next[i] = piles[i] ?? 3 + Math.random() * 3
      piles = next
    }

    const syncCount = () => {
      const n = targetCount()
      while (flakes.length < n) {
        const r = Math.random()
        const layer = r < LAYERS[0].share ? 0 : r < LAYERS[0].share + LAYERS[1].share ? 1 : 2
        flakes.push(spawn({ layer }, flakes.length > 0 && last > 0))
      }
      if (flakes.length > n) flakes.length = n
    }

    const frame = (t: number) => {
      tickPointer(t)
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      const time = t / 1000
      const { reduceMotion: rm, snowBoost: boost } = cfg.current
      const speedMul = rm ? 0.35 : 1 + (boost - 1) * 0.25
      const sy = window.scrollY
      const scrollDelta = Math.max(-80, Math.min(80, sy - lastScroll))
      lastScroll = sy
      const maxPile = 14 * (boost > 1 ? 1.6 : 1)

      ctx.clearRect(0, 0, w, h)
      const px = pointer.sx * 40
      const py = pointer.sy * 18

      for (const f of flakes) {
        const L = LAYERS[f.layer]
        f.y += f.vy * dt * speedMul - scrollDelta * L.depth * 0.25
        f.x += Math.sin(time * 0.7 + f.phase) * f.sway * dt + 8 * dt * L.depth
        if (f.x > w + 40) f.x = -30
        if (f.x < -40) f.x = w + 30
        if (f.y < -60) f.y = h + 10
        const dx = f.x + px * L.depth
        const dy = f.y + py * L.depth
        // land on the pile (mid + near layers only)
        const col = Math.max(0, Math.min(piles.length - 1, Math.floor(dx / COL) + 1))
        const ground = h - piles[col]
        if (dy >= ground) {
          if (f.layer > 0 && piles[col] < maxPile) {
            const add = f.r * 0.45
            piles[col] += add
            if (col > 0) piles[col - 1] += add * 0.4
            if (col < piles.length - 1) piles[col + 1] += add * 0.4
          }
          Object.assign(f, spawn({ layer: f.layer }, true))
          continue
        }
        const s = f.r * 3.2
        ctx.globalAlpha = L.alpha
        ctx.drawImage(sprite, dx - s / 2, dy - s / 2, s, s)
      }
      ctx.globalAlpha = 1

      // melt + smooth the pile
      for (let i = 0; i < piles.length; i++) {
        piles[i] = Math.max(2, piles[i] - dt * 0.25)
        if (piles[i] > maxPile) piles[i] -= dt * 4
      }
      for (let i = 1; i < piles.length - 1; i++) piles[i] = piles[i] * 0.9 + (piles[i - 1] + piles[i + 1]) * 0.05

      // draw the pile
      const grd = ctx.createLinearGradient(0, h - maxPile - 4, 0, h)
      grd.addColorStop(0, 'rgba(240,248,255,0.95)')
      grd.addColorStop(1, 'rgba(190,215,255,0.75)')
      ctx.fillStyle = grd
      ctx.beginPath()
      ctx.moveTo(0, h)
      ctx.lineTo(-COL, h - piles[0])
      for (let i = 1; i < piles.length; i++) {
        const x0 = (i - 1.5) * COL
        const x1 = (i - 0.5) * COL
        ctx.quadraticCurveTo(x0, h - piles[i - 1], (x0 + x1) / 2, h - (piles[i - 1] + piles[i]) / 2)
      }
      ctx.lineTo(w + COL, h)
      ctx.closePath()
      ctx.fill()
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
    syncCount()
    start()
    const onVis = () => (document.hidden ? stop() : start())
    const onResize = () => {
      resize()
      syncCount()
    }
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    const syncTimer = window.setInterval(syncCount, 500)
    return () => {
      stop()
      window.clearInterval(syncTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
      flakes = []
    }
  }, [])

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-30 h-full w-full" aria-hidden="true" />
}
