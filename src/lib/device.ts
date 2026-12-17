export type Tier = 'high' | 'mid' | 'low' | 'none'

let cachedWebGL: boolean | null = null
export function hasWebGL() {
  if (cachedWebGL !== null) return cachedWebGL
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    cachedWebGL = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cachedWebGL = false
  }
  return cachedWebGL
}

export function detectTier(): Tier {
  if (typeof window === 'undefined') return 'mid'
  const params = new URLSearchParams(window.location.search)
  if (params.has('2d')) return 'low' // debug: force 2D tree
  if (!hasWebGL()) return 'none'
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency || 4
  const mem = nav.deviceMemory || 4
  if (cores <= 2 || mem <= 2) return 'low'
  const small = Math.min(window.innerWidth, window.innerHeight) < 520
  if (small || cores <= 4 || mem <= 4) return 'mid'
  return 'high'
}

export function cappedDpr(max = 2) {
  return Math.min(max, window.devicePixelRatio || 1)
}

/** Particle budget multiplier by viewport area (1 ≈ 1280×800). */
export function areaFactor() {
  const a = window.innerWidth * window.innerHeight
  return Math.max(0.35, Math.min(1.4, a / (1280 * 800)))
}
