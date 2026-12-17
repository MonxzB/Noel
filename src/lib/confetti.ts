import confetti from 'canvas-confetti'

const GOLD = ['#ffd166', '#ffe29a', '#fff4d6', '#f5b942', '#ffffff']
const LOVE = ['#ff4d6d', '#ff8fab', '#ffd166', '#ffc2d1', '#ffffff']

let heart: confetti.Shape | null = null
function heartShape() {
  if (!heart) {
    try {
      heart = confetti.shapeFromPath({
        path: 'M167 72c19,-38 37,-56 75,-56 42,0 76,33 76,75 0,76 -76,151 -151,227 -76,-76 -151,-151 -151,-227 0,-42 33,-75 75,-75 38,0 57,18 76,56z',
      })
    } catch {
      heart = null
    }
  }
  return heart
}

export function goldConfetti(reduced = false) {
  const base = { colors: GOLD, zIndex: 120, disableForReducedMotion: false }
  if (reduced) {
    confetti({ ...base, particleCount: 40, spread: 70, origin: { y: 0.6 }, ticks: 120 })
    return
  }
  confetti({ ...base, particleCount: 120, spread: 90, startVelocity: 45, origin: { y: 0.65 } })
  setTimeout(() => confetti({ ...base, particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } }), 180)
  setTimeout(() => confetti({ ...base, particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } }), 300)
}

export function mintConfetti(origin: { x: number; y: number }, reduced = false) {
  confetti({
    particleCount: reduced ? 30 : 110,
    spread: 75,
    startVelocity: 38,
    origin,
    colors: ['#2dd4a7', '#ffd166', '#ff4d6d', '#a78bfa', '#67e8f9'],
    zIndex: 120,
    scalar: 0.9,
  })
}

/** Heart-shaped fireworks for the finale. */
export function heartFireworks(reduced = false) {
  const shape = heartShape()
  const shapes: confetti.Shape[] = shape ? [shape] : ['circle']
  const fire = (x: number, y: number) =>
    confetti({
      particleCount: reduced ? 20 : 45,
      spread: 360,
      startVelocity: 26,
      gravity: 0.6,
      decay: 0.92,
      ticks: 180,
      scalar: 1.6,
      origin: { x, y },
      shapes,
      colors: LOVE,
      zIndex: 120,
    })
  if (reduced) {
    fire(0.5, 0.45)
    return
  }
  const bursts = [
    [0.5, 0.35],
    [0.25, 0.4],
    [0.75, 0.38],
    [0.38, 0.25],
    [0.62, 0.22],
    [0.5, 0.45],
  ]
  bursts.forEach(([x, y], i) => setTimeout(() => fire(x, y), i * 380))
}
