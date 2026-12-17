/** Cached glow sprites for canvas particle drawing. */
const cache = new Map<string, HTMLCanvasElement>()

export function glowSprite(color: string, size = 32, hardness = 0.25) {
  const key = `g:${color}:${size}:${hardness}`
  let c = cache.get(key)
  if (c) return c
  c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, '#ffffff')
  grd.addColorStop(hardness * 0.5, color)
  grd.addColorStop(hardness, hexA(color, 0.55))
  grd.addColorStop(1, hexA(color, 0))
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  cache.set(key, c)
  return c
}

/** 4-point sparkle star sprite */
export function sparkleSprite(color: string, size = 48) {
  const key = `s:${color}:${size}`
  let c = cache.get(key)
  if (c) return c
  c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const m = size / 2
  const glow = g.createRadialGradient(m, m, 0, m, m, m)
  glow.addColorStop(0, hexA(color, 0.55))
  glow.addColorStop(1, hexA(color, 0))
  g.fillStyle = glow
  g.fillRect(0, 0, size, size)
  g.fillStyle = '#fff'
  g.beginPath()
  const r = m * 0.95
  const k = m * 0.14
  g.moveTo(m, m - r)
  g.quadraticCurveTo(m + k, m - k, m + r, m)
  g.quadraticCurveTo(m + k, m + k, m, m + r)
  g.quadraticCurveTo(m - k, m + k, m - r, m)
  g.quadraticCurveTo(m - k, m - k, m, m - r)
  g.fill()
  g.globalCompositeOperation = 'source-atop'
  g.fillStyle = hexA(color, 0.45)
  g.fillRect(0, 0, size, size)
  cache.set(key, c)
  return c
}

export function hexA(hex: string, a: number) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}
