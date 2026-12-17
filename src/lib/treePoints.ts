/** Shared point-cloud generator for the spiral Christmas tree (3D + 2D fallback). */

export const TREE_H = 4.2
export const TREE_R = 1.7

export const PALETTE = [
  '#2dd4a7', // 0 emerald
  '#1fb98f', // 1 deep emerald
  '#5eead4', // 2 teal
  '#ffd166', // 3 gold
  '#ff4d6d', // 4 noel red
  '#ff8fab', // 5 pink
  '#e0f2fe', // 6 ice white
  '#67e8f9', // 7 cyan
  '#c4b5fd', // 8 lavender
]

export interface TreePoints {
  count: number
  positions: Float32Array // xyz
  colorIdx: Uint8Array
  phase: Float32Array
  scale: Float32Array
  twinkle: Float32Array // 0 = foliage, 1 = blinking light
}

// small deterministic PRNG so the tree looks the same each load
function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateTree(total: number, seed = 2512): TreePoints {
  const rnd = mulberry32(seed)
  const positions = new Float32Array(total * 3)
  const colorIdx = new Uint8Array(total)
  const phase = new Float32Array(total)
  const scale = new Float32Array(total)
  const twinkle = new Float32Array(total)

  const garland = Math.floor(total * 0.3)
  const ground = Math.floor(total * 0.08)
  const body = total - garland - ground
  let i = 0

  const put = (x: number, y: number, z: number, c: number, s: number, tw: number) => {
    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z
    colorIdx[i] = c
    phase[i] = rnd() * Math.PI * 2
    scale[i] = s
    twinkle[i] = tw
    i++
  }

  // 1) foliage volume, denser near the surface and bottom
  for (let k = 0; k < body; k++) {
    const t = 1 - Math.cbrt(rnd()) // height 0..1 (more at the bottom)
    const y = -TREE_H / 2 + t * TREE_H
    const maxR = TREE_R * Math.pow(1 - t, 0.95)
    const r = maxR * (0.55 + 0.45 * Math.sqrt(rnd()))
    const a = rnd() * Math.PI * 2
    const isLight = rnd() < 0.09
    const c = isLight ? [3, 4, 5, 3, 7, 8][Math.floor(rnd() * 6)] : [0, 0, 1, 2, 1][Math.floor(rnd() * 5)]
    put(Math.cos(a) * r, y, Math.sin(a) * r, c, isLight ? 1.5 + rnd() : 0.6 + rnd() * 0.6, isLight ? 1 : 0.15)
  }

  // 2) two spiral garlands of warm lights
  const turns = 5.5
  for (let k = 0; k < garland; k++) {
    const arm = k % 2
    const t = (k / garland) * 0.96
    const y = -TREE_H / 2 + t * TREE_H
    const r = TREE_R * (1 - t) * 1.04 + 0.03
    const a = t * turns * Math.PI * 2 + arm * Math.PI
    const j = 0.05
    const c = arm === 0 ? (rnd() < 0.8 ? 3 : 6) : rnd() < 0.7 ? 5 : 4
    put(
      Math.cos(a) * r + (rnd() - 0.5) * j,
      y + (rnd() - 0.5) * j,
      Math.sin(a) * r + (rnd() - 0.5) * j,
      c,
      0.9 + rnd() * 0.9,
      0.85,
    )
  }

  // 3) faint snowy ring at the base
  for (let k = 0; k < ground; k++) {
    const a = rnd() * Math.PI * 2
    const r = TREE_R * (0.6 + rnd() * 0.85)
    put(Math.cos(a) * r, -TREE_H / 2 - 0.08 + (rnd() - 0.5) * 0.06, Math.sin(a) * r, rnd() < 0.7 ? 6 : 7, 0.5 + rnd() * 0.5, 0.4)
  }

  return { count: i, positions, colorIdx, phase, scale, twinkle }
}
