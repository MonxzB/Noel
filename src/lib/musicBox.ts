/**
 * Placeholder background music: a gentle WebAudio "music box" playing Silent Night
 * (public domain). Used only when public/audio file is missing / fails to play.
 */
const NOTE: Record<string, number> = {}
;(() => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  for (let o = 1; o <= 6; o++)
    names.forEach((n, i) => {
      const midi = (o + 1) * 12 + i
      NOTE[n + o] = 440 * Math.pow(2, (midi - 69) / 12)
    })
})()

// [note, duration in eighths]
const MELODY: [string, number][] = [
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['B4', 6],
  ['C5', 4], ['C5', 2], ['G4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['F5', 3], ['D5', 1], ['B4', 2],
  ['C5', 6], ['E5', 6],
  ['C5', 3], ['G4', 1], ['E4', 2], ['G4', 3], ['F4', 1], ['D4', 2], ['C4', 12],
]
// one bass note per measure (6 eighths)
const BASS = 'C3 C3 C3 C3 G2 G2 C3 C3 F2 C3 C3 C3 F2 C3 C3 C3 G2 G2 C3 C3 C3 G2 C3 C3'.split(' ')

const EIGHTH = 0.3

export interface MusicBox {
  start: () => void
  stop: () => void
  setVolume: (v: number) => void
}

export function createMusicBox(ctx: AudioContext, volume = 0.4): MusicBox {
  const master = ctx.createGain()
  master.gain.value = 0
  const comp = ctx.createDynamicsCompressor()
  // soft echo for a "snowy room" feel
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 0.36
  const fb = ctx.createGain()
  fb.gain.value = 0.28
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2200
  delay.connect(lp).connect(fb).connect(delay)
  master.connect(comp)
  master.connect(delay)
  lp.connect(comp)
  comp.connect(ctx.destination)

  // schedule list (absolute eighth offsets)
  const events: { t: number; f: number; bass?: boolean; len: number }[] = []
  let t = 0
  for (const [n, d] of MELODY) {
    events.push({ t, f: NOTE[n], len: d })
    t += d
  }
  const total = t
  BASS.forEach((n, i) => events.push({ t: i * 6, f: NOTE[n], bass: true, len: 6 }))
  events.sort((a, b) => a.t - b.t)

  let timer: number | null = null
  let loopStart = 0
  let idx = 0

  function bell(time: number, f: number, bass: boolean, len: number) {
    const g = ctx.createGain()
    const dur = bass ? Math.min(3, len * EIGHTH + 0.8) : 1.8
    const peak = bass ? 0.12 : 0.22
    g.gain.setValueAtTime(0.0001, time)
    g.gain.exponentialRampToValueAtTime(peak, time + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur)
    g.connect(master)
    const partials = bass ? [[1, 1], [2, 0.15]] : [[1, 1], [2, 0.3], [3.01, 0.08], [4.2, 0.04]]
    for (const [mul, amp] of partials) {
      const o = ctx.createOscillator()
      o.type = bass ? 'triangle' : 'sine'
      o.frequency.value = f * mul
      const pg = ctx.createGain()
      pg.gain.value = amp
      o.connect(pg).connect(g)
      o.start(time)
      o.stop(time + dur + 0.05)
    }
  }

  function schedule() {
    const ahead = ctx.currentTime + 0.4
    for (;;) {
      if (idx >= events.length) {
        idx = 0
        loopStart += (total + 6) * EIGHTH // small rest between loops
      }
      const e = events[idx]
      const time = loopStart + e.t * EIGHTH
      if (time > ahead) break
      if (time >= ctx.currentTime - 0.05) bell(time, e.f, !!e.bass, e.len)
      idx++
    }
  }

  return {
    start() {
      if (timer != null) return
      loopStart = ctx.currentTime + 0.15
      idx = 0
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
      master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.5)
      schedule()
      timer = window.setInterval(schedule, 120)
    },
    stop() {
      if (timer != null) window.clearInterval(timer)
      timer = null
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4)
    },
    setVolume(v: number) {
      volume = v
    },
  }
}
