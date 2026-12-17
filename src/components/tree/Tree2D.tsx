import { useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { PALETTE, TREE_H, TREE_R, generateTree } from '../../lib/treePoints'
import { pointer, tickPointer } from '../../lib/pointer'
import { glowSprite, hexA, sparkleSprite } from '../../lib/sprites'

interface Props {
  burst?: boolean
  className?: string
  /** point budget multiplier */
  density?: number
}

/**
 * Canvas-2D spiral point-cloud tree (perspective-projected).
 * Used as the WebGL fallback and for the interactive ornament tree.
 */
export default function Tree2D({ burst = false, className = '', density = 1 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduceMotion } = useApp()
  const state = useRef({ burst, burstAt: burst ? -10 : 0, reduceMotion })
  if (burst && !state.current.burst) state.current.burstAt = performance.now() / 1000
  state.current.burst = burst
  state.current.reduceMotion = reduceMotion

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let w = 0
    let h = 0
    let raf = 0
    let running = false
    let visible = true
    let angle = 0.6
    let last = 0

    const small = window.innerWidth < 640
    const n = Math.round((small ? 1300 : 2200) * density)
    const tree = generateTree(n, 1225)
    const sprites = PALETTE.map((c) => glowSprite(c, 32, 0.2))
    const starSprite = sparkleSprite('#ffd166', 96)
    const halo = glowSprite('#ffd166', 64, 0.14)

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const r = canvas.getBoundingClientRect()
      w = Math.max(1, r.width)
      h = Math.max(1, r.height)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (t: number) => {
      tickPointer(t)
      const time = t / 1000
      const dt = last ? Math.min(0.05, time - last) : 0.016
      last = time
      const { burst: b, burstAt, reduceMotion: rm } = state.current
      if (!rm) angle += dt * (0.32 + (b ? 0.25 : 0)) + pointer.sx * dt * 0.6
      const sinceBurst = b ? time - burstAt : 99
      const glowBoost = b ? 1.18 + Math.max(0, 1.0 - sinceBurst) * 0.45 : 1

      ctx.clearRect(0, 0, w, h)
      const scale = Math.min((h * 0.66) / (TREE_H + 0.9), (w * 0.84) / (2 * TREE_R * 1.35))
      const cx = w / 2
      const cy = h * 0.57
      const D = 9
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const tilt = pointer.sy * 0.12
      const base = scale * 0.058

      ctx.globalCompositeOperation = 'lighter'
      const P = tree.positions
      for (let i = 0; i < tree.count; i++) {
        const x = P[i * 3]
        const y = P[i * 3 + 1]
        const z = P[i * 3 + 2]
        const xr = x * cos - z * sin
        const zr = x * sin + z * cos
        const yr = y + zr * tilt
        const s = D / (D - zr)
        const sx = cx + xr * s * scale
        const sy = cy - yr * s * scale
        const tw = tree.twinkle[i]
        const blink = rm ? 0.78 : 0.45 + 0.55 * Math.sin(time * (1.4 + tw * 2.6) + tree.phase[i])
        const depth = 0.42 + 0.58 * ((zr + TREE_R) / (2 * TREE_R))
        const size = base * tree.scale[i] * s * (0.9 + tw * blink * 0.65) * (b ? 1.08 : 1) * 1.65
        const alphaBase = tw > 0.5 ? 0.32 + 0.52 * blink : 0.24 + 0.16 * blink
        ctx.globalAlpha = Math.min(0.9, depth * alphaBase * glowBoost)
        ctx.drawImage(sprites[tree.colorIdx[i]], sx - size / 2, sy - size / 2, size, size)
      }

      // star on top
      const topY = cy - (TREE_H / 2 + 0.22) * scale
      const pulse = rm ? 1 : 1 + 0.08 * Math.sin(time * 2.2)
      const starSize = scale * 0.82 * pulse * (b ? 1.18 : 1)
      ctx.globalAlpha = b ? 0.9 : 0.72
      ctx.drawImage(halo, cx - starSize * 1.35, topY - starSize * 1.35, starSize * 2.7, starSize * 2.7)

      if (b) {
        // rays
        ctx.save()
        ctx.translate(cx, topY)
        ctx.rotate(rm ? 0 : time * 0.25)
        const rays = 14
        const len = scale * (2.2 + Math.max(0, 1.5 - sinceBurst) * 2)
        for (let k = 0; k < rays; k++) {
          ctx.rotate((Math.PI * 2) / rays)
          const g = ctx.createLinearGradient(0, 0, len, 0)
          g.addColorStop(0, hexA('#ffe29a', 0.55))
          g.addColorStop(1, hexA('#ffd166', 0))
          ctx.fillStyle = g
          ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3 + k)
          ctx.beginPath()
          ctx.moveTo(0, -2)
          ctx.lineTo(len, -0.5)
          ctx.lineTo(len, 0.5)
          ctx.lineTo(0, 2)
          ctx.fill()
        }
        ctx.restore()
        // shockwave ring right after unlocking
        if (sinceBurst < 1.6) {
          const k = sinceBurst / 1.6
          ctx.globalAlpha = (1 - k) * 0.8
          ctx.strokeStyle = '#ffd166'
          ctx.lineWidth = 3 * (1 - k) + 0.5
          ctx.beginPath()
          ctx.arc(cx, cy, scale * (0.3 + k * 4), 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.save()
      ctx.translate(cx, topY)
      ctx.rotate(rm ? 0 : Math.sin(time * 0.8) * 0.15)
      ctx.globalAlpha = 1
      ctx.drawImage(starSprite, -starSize / 2, -starSize / 2, starSize, starSize)
      ctx.restore()

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = (t: number) => {
      draw(t)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || document.hidden || !visible) return
      running = true
      last = 0
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    resize()
    draw(performance.now())
    start()

    const ro = new ResizeObserver(() => {
      resize()
      draw(performance.now())
    })
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) start()
      else stop()
    })
    io.observe(canvas)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [density])

  return <canvas ref={ref} className={`block h-full w-full ${className}`} aria-hidden="true" />
}
