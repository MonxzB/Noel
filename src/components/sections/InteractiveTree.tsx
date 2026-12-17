import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { goldConfetti } from '../../lib/confetti'
import { emitSparkles } from '../../lib/events'
import { lockScroll, scrollToEl } from '../../lib/scroll'
import Tree2D from '../tree/Tree2D'

interface OrnamentPos {
  x: number // %
  y: number // %
  color: string
  glow: string
}

// 8 balanced positions placed inside the pine-cone silhouette of Tree2D
const POSITIONS: OrnamentPos[] = [
  { x: 50, y: 36, color: '#ff4d6d', glow: 'rgba(255,77,109,0.7)' },
  { x: 42, y: 46, color: '#ffd166', glow: 'rgba(255,209,102,0.7)' },
  { x: 59, y: 48, color: '#2dd4a7', glow: 'rgba(45,212,167,0.7)' },
  { x: 37, y: 58, color: '#c4b5fd', glow: 'rgba(196,181,253,0.7)' },
  { x: 52, y: 61, color: '#ff4d6d', glow: 'rgba(255,77,109,0.7)' },
  { x: 64, y: 64, color: '#ffd166', glow: 'rgba(255,209,102,0.7)' },
  { x: 34, y: 74, color: '#67e8f9', glow: 'rgba(103,232,249,0.7)' },
  { x: 58, y: 77, color: '#ff8fab', glow: 'rgba(255,143,171,0.7)' },
]

interface Props {
  opened: number[]
  onOpen: (index: number) => void
  allOpened: boolean
}

export default function InteractiveTree({ opened, onOpen, allOpened }: Props) {
  const { reduceMotion } = useApp()
  const wishes = content.wishes.slice(0, POSITIONS.length)
  const total = wishes.length
  const [active, setActive] = useState<number | null>(null)
  const [justUnlocked, setJustUnlocked] = useState(false)
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const celebratePending = useRef(false)

  // Modal keyboard Esc + focus management
  useEffect(() => {
    if (active === null) return
    lockScroll(true)
    closeBtnRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [active])

  const triggerCelebration = () => {
    setJustUnlocked(true)
    goldConfetti(reduceMotion)
    const cx = window.innerWidth / 2
    const cy = window.innerHeight * 0.4
    emitSparkles({ x: cx, y: cy, count: 55, power: 420, colors: ['#ffd166', '#ffe29a', '#ffffff', '#ff8fab'] })
  }

  const closeModal = () => {
    setActive(null)
    window.setTimeout(() => lastTriggerRef.current?.focus(), 40)
    if (celebratePending.current) {
      celebratePending.current = false
      window.setTimeout(triggerCelebration, 250)
    }
  }

  const handleOrnamentClick = (i: number, e: React.MouseEvent<HTMLButtonElement>) => {
    lastTriggerRef.current = e.currentTarget
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = POSITIONS[i]
    const wasOpened = opened.includes(i)

    emitSparkles({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      count: wasOpened ? 14 : 34,
      power: wasOpened ? 180 : 320,
      colors: [pos.color, '#ffd166', '#ffffff'],
    })

    if (!wasOpened) {
      onOpen(i)
      if (opened.length + 1 >= total) {
        celebratePending.current = true
      }
    }
    setActive(i)
  }

  const progressPct = Math.round((opened.length / total) * 100)

  return (
    <section id="interactive-tree" className="section flex flex-col items-center text-center">
      {/* Header */}
      <motion.div
        className="max-w-xl"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <div className="chip mb-3">
          <span className="h-2 w-2 rounded-full bg-noel shadow-[0_0_8px_#ff4d6d]" />
          <span>{content.treeSection.badge}</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {content.treeSection.title}
        </h2>
        <p className="mt-2 text-sm text-white/70 sm:text-base">{content.treeSection.subtitle}</p>
      </motion.div>

      {/* Progress Bar */}
      <div className="glass mt-6 w-full max-w-md px-5 py-3.5">
        <div className="flex items-center justify-between text-xs font-medium sm:text-sm">
          <span className="font-display text-white/85">
            {opened.length}/{total} lời chúc đã mở
          </span>
          <span className={allOpened ? 'font-display text-emerald' : 'font-mono text-gold'}>
            {allOpened ? 'Đã mở hết ✓' : `${progressPct}%`}
          </span>
        </div>
        <div
          className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuenow={opened.length}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label="Tiến độ mở lời chúc trên cây thông"
        >
          <motion.div
            className="h-full rounded-full"
            style={{
              background: allOpened
                ? 'linear-gradient(90deg, #2dd4a7, #ffd166)'
                : 'linear-gradient(90deg, #ff4d6d, #ffd166, #2dd4a7)',
            }}
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Interactive Tree Canvas + Ornament Buttons */}
      <div className="relative mt-6 aspect-[4/5] w-full max-w-[440px] select-none sm:max-w-[500px]">
        <Tree2D burst={allOpened || justUnlocked} density={0.85} />

        {wishes.map((_, i) => {
          const p = POSITIONS[i]
          const isOpen = opened.includes(i)
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => handleOrnamentClick(i, e)}
              className="group absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-gold"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-label={
                isOpen
                  ? `Quả châu số ${i + 1} (đã mở) — bấm để đọc lại lời chúc`
                  : `Mở lời chúc số ${i + 1}`
              }
            >
              {/* Ping hint ring for unopened ornaments */}
              {!isOpen && (
                <span
                  className="pointer-events-none absolute h-8 w-8 rounded-full border-2"
                  style={{
                    borderColor: p.color,
                    animation: `ornament-ping 2.2s cubic-bezier(0,0,0.2,1) ${(i * 0.28).toFixed(2)}s infinite`,
                  }}
                />
              )}

              {/* Glowing ornament orb */}
              <span
                className="relative flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-125 group-active:scale-95"
                style={{
                  background: isOpen
                    ? 'radial-gradient(circle at 35% 30%, #ffffff, #ffe8a3 45%, #ffd166 100%)'
                    : `radial-gradient(circle at 32% 28%, #ffffff, ${p.color} 55%, #160a24 120%)`,
                  boxShadow: isOpen
                    ? '0 0 18px 4px rgba(255,209,102,0.85), inset 0 0 6px #fff'
                    : `0 0 14px 2px ${p.glow}`,
                }}
              >
                <span className="text-[11px] font-bold text-[#050816]">
                  {isOpen ? '★' : i + 1}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* Unlock Status Banner */}
      <div className="mt-4 min-h-[56px]">
        {allOpened ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <p className="text-sm font-medium text-gold sm:text-base">{content.treeSection.unlockedText}</p>
            <button
              type="button"
              onClick={() => scrollToEl(document.getElementById('timeline'))}
              className="btn-neon px-6 text-sm"
            >
              Khám phá tiếp ↓
            </button>
          </motion.div>
        ) : (
          <p className="text-xs text-white/50 sm:text-sm">🔒 {content.treeSection.lockedText}</p>
        )}
      </div>

      {/* Glass Modal for Wish */}
      <AnimatePresence>
        {active !== null && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#030510]/75 px-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wish-modal-title"
          >
            <motion.div
              className="glass glass-strong relative w-full max-w-md overflow-hidden p-7 text-center sm:p-9"
              initial={{ opacity: 0, scale: 0.86, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Soft radial aura inside modal */}
              <div
                className="pointer-events-none absolute -top-20 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full blur-3xl"
                style={{ background: POSITIONS[active].glow }}
              />

              <div className="relative z-10">
                <div className="chip mx-auto mb-5">
                  <span className="text-gold">✦</span>
                  <span id="wish-modal-title">
                    Lời chúc #{active + 1} / {total}
                  </span>
                </div>

                <p className="font-hand text-3xl leading-relaxed text-[#fff9ea] sm:text-4xl">
                  “{wishes[active]}”
                </p>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeModal}
                  className="btn-neon mt-8 w-full text-sm"
                >
                  {opened.length >= total && celebratePending.current
                    ? 'Thắp sáng cây thông ✨'
                    : 'Giữ lại trong tim 💖'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
