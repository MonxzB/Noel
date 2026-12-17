import Lenis from 'lenis'

let lenis: Lenis | null = null

export function initLenis() {
  if (lenis) return lenis
  lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.2 })
  let raf = 0
  const loop = (t: number) => {
    lenis?.raf(t)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  const inst = lenis
  ;(inst as unknown as { __raf: number }).__raf = raf
  return inst
}

export function destroyLenis() {
  if (!lenis) return
  cancelAnimationFrame((lenis as unknown as { __raf: number }).__raf)
  lenis.destroy()
  lenis = null
}

export function scrollToEl(el: HTMLElement | null, offset = -24) {
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.6 })
  else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset
    window.scrollTo({ top, behavior: 'smooth' })
  }
}

export function lockScroll(lock: boolean) {
  if (lenis) {
    if (lock) lenis.stop()
    else lenis.start()
  }
  document.documentElement.style.overflow = lock ? 'hidden' : ''
}
