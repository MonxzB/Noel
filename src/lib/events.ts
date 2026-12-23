/** Tiny DOM-event bus between independent canvases/components. */

export interface SparkleBurstDetail {
  x: number
  y: number
  count?: number
  colors?: string[]
  power?: number
}

export function emitSparkles(detail: SparkleBurstDetail) {
  window.dispatchEvent(new CustomEvent<SparkleBurstDetail>('cc:sparkles', { detail }))
}

export function onSparkles(fn: (d: SparkleBurstDetail) => void) {
  const h = (e: Event) => fn((e as CustomEvent<SparkleBurstDetail>).detail)
  window.addEventListener('cc:sparkles', h)
  return () => window.removeEventListener('cc:sparkles', h)
}
