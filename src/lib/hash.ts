/** Deterministic fake tx hash (purely decorative). */
export function fakeHash(seed: string, length = 64) {
  let h1 = 0xdeadbeef ^ seed.length
  let h2 = 0x41c6ce57 ^ seed.length
  // Mix the entire seed first so similar strings never share the same prefix
  for (let k = 0; k < seed.length; k++) {
    const ch = seed.charCodeAt(k)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
    h1 ^= h2 >>> 15
    h2 ^= h1 >>> 13
  }
  let out = ''
  let i = 0
  while (out.length < length) {
    h1 = Math.imul(h1 ^ (i + 0x9e3779b9), 2654435761)
    h2 = Math.imul(h2 ^ (i * 31 + 0x85ebca6b), 1597334677)
    h1 ^= h2 >>> 15
    h2 ^= h1 >>> 13
    out += ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0')
    i++
  }
  return '0x' + out.slice(0, length)
}

export function shortHash(hash: string, head = 6, tail = 4) {
  return `${hash.slice(0, head + 2)}…${hash.slice(-tail)}`
}
