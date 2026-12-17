/**
 * Global pointer/tilt store (no React re-renders).
 * x, y in [-1, 1]. Fed by mouse on desktop and by device orientation on phones.
 */
type Listener = () => void

export const pointer = {
  x: 0,
  y: 0,
  /** smoothed values, updated by tick() */
  sx: 0,
  sy: 0,
  source: 'none' as 'none' | 'mouse' | 'gyro',
}

const listeners = new Set<Listener>()
let started = false
let gyroBase: { beta: number; gamma: number } | null = null

function clamp(v: number, a = -1, b = 1) {
  return Math.max(a, Math.min(b, v))
}

function onMouse(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1
  pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  pointer.source = 'mouse'
  listeners.forEach((l) => l())
}

function onOrient(e: DeviceOrientationEvent) {
  if (e.beta == null || e.gamma == null) return
  if (pointer.source === 'mouse') return
  if (!gyroBase) gyroBase = { beta: e.beta, gamma: e.gamma }
  // slowly drift base so the "neutral" position follows how the phone is held
  gyroBase.beta += (e.beta - gyroBase.beta) * 0.004
  gyroBase.gamma += (e.gamma - gyroBase.gamma) * 0.004
  pointer.x = clamp((e.gamma - gyroBase.gamma) / 25)
  pointer.y = clamp((e.beta - gyroBase.beta) / 25)
  pointer.source = 'gyro'
  listeners.forEach((l) => l())
}

export function startPointer() {
  if (started || typeof window === 'undefined') return
  started = true
  window.addEventListener('pointermove', onMouse, { passive: true })
  window.addEventListener('deviceorientation', onOrient, { passive: true })
}

/** Must be called inside a user gesture on iOS 13+. */
export async function requestGyroPermission() {
  try {
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } })
      .DeviceOrientationEvent
    if (DOE && typeof DOE.requestPermission === 'function') {
      await DOE.requestPermission()
    }
  } catch {
    /* user denied or not supported — mouse/touch still works */
  }
}

/** Call once per frame from any RAF loop; cheap & idempotent per frame. */
let lastTick = 0
export function tickPointer(now: number) {
  // several RAF loops call this; only advance once per ~frame
  if (now - lastTick < 12) return
  lastTick = now
  pointer.sx += (pointer.x - pointer.sx) * 0.06
  pointer.sy += (pointer.y - pointer.sy) * 0.06
}

export function subscribePointer(l: Listener) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
