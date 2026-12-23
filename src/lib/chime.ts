let chimeCtx: AudioContext | null = null

/** Soft synthesized "ting" chime when a gift box lid pops open. */
export function playTingChime(volume = 0.12) {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    if (!chimeCtx) chimeCtx = new AC()
    if (chimeCtx.state === 'suspended') {
      void chimeCtx.resume().catch(() => {})
    }
    const now = chimeCtx.currentTime
    const osc1 = chimeCtx.createOscillator()
    const osc2 = chimeCtx.createOscillator()
    const gain = chimeCtx.createGain()

    osc1.type = 'sine'
    osc2.type = 'triangle'
    osc1.frequency.setValueAtTime(1046.5, now) // C6
    osc2.frequency.setValueAtTime(1567.98, now) // G6

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65)

    osc1.connect(gain)
    osc2.connect(gain)
    gain.connect(chimeCtx.destination)

    osc1.start(now)
    osc2.start(now + 0.03)
    osc1.stop(now + 0.7)
    osc2.stop(now + 0.7)
  } catch {
    /* ignore if audio context unavailable */
  }
}
