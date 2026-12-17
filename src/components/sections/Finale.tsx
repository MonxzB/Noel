import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { heartFireworks } from '../../lib/confetti'
import { emitSparkles } from '../../lib/events'

interface EscapePos {
  fromX: number
  fromY: number
  x: number
  y: number
  w: number
  rot: number
}

export default function Finale() {
  const { reduceMotion, setSnowBoost } = useApp()
  const [answer, setAnswer] = useState<'none' | 'yes'>('none')
  const [starKey, setStarKey] = useState(0)
  const [escapePos, setEscapePos] = useState<EscapePos | null>(null)
  const [dodges, setDodges] = useState(0)
  const yesRef = useRef<HTMLButtonElement>(null)
  const noRef = useRef<HTMLButtonElement>(null)

  const handleYes = (e: React.MouseEvent<HTMLButtonElement>) => {
    setAnswer('yes')
    setEscapePos(null)
    setSnowBoost(2.1)
    heartFireworks(reduceMotion)
    const r = e.currentTarget.getBoundingClientRect()
    emitSparkles({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: 45,
      power: 360,
      colors: ['#ff4d6d', '#ff8fab', '#ffd166', '#ffffff'],
    })
  }

  const dodge = useCallback((clientX?: number, clientY?: number) => {
    const btnRect = noRef.current?.getBoundingClientRect()
    const bw = Math.min(btnRect?.width ?? 190, window.innerWidth - 32)
    const bh = btnRect?.height ?? 48
    const padX = 16
    const padTop = 72
    const padBottom = 96
    const maxX = Math.max(padX, window.innerWidth - bw - padX)
    const maxY = Math.max(padTop, window.innerHeight - bh - padBottom)

    const yesRect = yesRef.current?.getBoundingClientRect()
    const avoidX = clientX ?? (btnRect ? btnRect.left + bw / 2 : window.innerWidth / 2)
    const avoidY = clientY ?? (btnRect ? btnRect.top + bh / 2 : window.innerHeight / 2)

    if (btnRect) {
      emitSparkles({
        x: btnRect.left + bw / 2,
        y: btnRect.top + bh / 2,
        count: 10,
        power: 160,
        colors: ['#ffd166', '#ff8fab', '#ffffff'],
      })
    }

    let bestX = padX
    let bestY = padTop
    let bestScore = -1

    for (let k = 0; k < 28; k++) {
      const cx = padX + Math.random() * Math.max(1, maxX - padX)
      const cy = padTop + Math.random() * Math.max(1, maxY - padTop)

      // Avoid overlapping the "Đồng ý" button
      if (yesRect) {
        const buf = 24
        const overlapsYes =
          cx < yesRect.right + buf &&
          cx + bw > yesRect.left - buf &&
          cy < yesRect.bottom + buf &&
          cy + bh > yesRect.top - buf
        if (overlapsYes) continue
      }

      const distPointer = Math.hypot(cx + bw / 2 - avoidX, cy + bh / 2 - avoidY)
      const distPrev = btnRect
        ? Math.hypot(cx - btnRect.left, cy - btnRect.top)
        : 200
      const score = Math.min(distPointer, distPrev)
      if (score > bestScore) {
        bestScore = score
        bestX = cx
        bestY = cy
      }
      if (distPointer >= 150 && distPrev >= 120) break
    }

    setEscapePos({
      fromX: btnRect?.left ?? bestX,
      fromY: btnRect?.top ?? bestY,
      x: bestX,
      y: bestY,
      w: bw,
      rot: (Math.random() - 0.5) * 24,
    })
    setDodges((d) => d + 1)
  }, [])

  // Keep escaped button inside viewport if window resizes
  useEffect(() => {
    if (!escapePos) return
    const onResize = () => {
      setEscapePos((prev) => {
        if (!prev) return null
        const maxX = Math.max(16, window.innerWidth - prev.w - 16)
        const maxY = Math.max(72, window.innerHeight - 144)
        return {
          ...prev,
          x: Math.min(prev.x, maxX),
          y: Math.min(prev.y, maxY),
        }
      })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [escapePos])

  const primaryContact = content.contacts[0]
  const otherContacts = content.contacts.slice(1)
  const yesScale = Math.min(1.16, 1 + dodges * 0.025)

  return (
    <section
      id="finale"
      className="relative mt-8 flex min-h-[85dvh] w-full flex-col items-center justify-between overflow-hidden px-5 pb-12 pt-24 text-center sm:px-8"
      style={{
        background:
          'linear-gradient(180deg, transparent 0%, rgba(2,4,14,0.55) 28%, rgba(2,3,10,0.88) 100%)',
      }}
    >
      {/* Shooting star triggered when scrolling into Finale */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-12 h-40 overflow-hidden"
        onViewportEnter={() => setStarKey((k) => k + 1)}
        viewport={{ once: false, amount: 0.3 }}
        aria-hidden="true"
      >
        {!reduceMotion && starKey > 0 && (
          <div
            key={starKey}
            className="absolute right-[-10%] top-8 h-[2px] w-44 rounded-full"
            style={{
              background: 'linear-gradient(90deg, #ffffff, #ffd166 40%, transparent 100%)',
              boxShadow: '0 0 12px 2px rgba(255,209,102,0.8)',
              animation: 'shooting 2.2s cubic-bezier(0.2, 0.6, 0.3, 1) forwards',
            }}
          />
        )}
      </motion.div>

      {/* Center question & response */}
      <div className="relative z-10 my-auto w-full max-w-xl">
        <motion.div
          className="glass glass-strong px-6 py-10 sm:px-10 sm:py-12"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.8 }}
        >
          <div className="chip mx-auto mb-5">
            <span className="h-2 w-2 rounded-full bg-noel shadow-[0_0_8px_#ff4d6d]" />
            <span>{content.finale.badge}</span>
          </div>

          <h2 className="font-hand text-4xl font-bold leading-snug text-white sm:text-5xl">
            {content.finale.question}
          </h2>

          <AnimatePresence mode="wait">
            {answer === 'none' && (
              <motion.div
                key="buttons"
                className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                <motion.button
                  ref={yesRef}
                  type="button"
                  onClick={handleYes}
                  animate={{ scale: yesScale }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className="btn-neon w-full sm:w-auto sm:min-w-[190px]"
                >
                  {content.finale.yesButton}
                </motion.button>
                {!escapePos && (
                  <button
                    ref={noRef}
                    type="button"
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') dodge(e.clientX, e.clientY)
                    }}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      dodge(e.clientX, e.clientY)
                    }}
                    onClick={(e) => {
                      e.preventDefault()
                      dodge(e.clientX, e.clientY)
                    }}
                    onFocus={() => dodge()}
                    className="btn-ghost w-full select-none sm:w-auto sm:min-w-[190px]"
                  >
                    {content.finale.thinkButton}
                  </button>
                )}
              </motion.div>
            )}

            {answer === 'yes' && (
              <motion.div
                key="yes"
                className="mt-7 flex flex-col items-center"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                aria-live="polite"
              >
                <p className="text-base leading-relaxed text-[#fff5e6] sm:text-lg">
                  {content.finale.yesMessage}
                </p>

                {primaryContact && (
                  <a
                    href={primaryContact.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-neon mt-7 px-8"
                  >
                    💌 {content.finale.contactButton} ({primaryContact.label})
                  </a>
                )}

                {otherContacts.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-white/60">
                    <span>Hoặc nhắn qua:</span>
                    {otherContacts.map((c) => (
                      <a
                        key={c.label}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center rounded-full px-3 underline decoration-gold/50 underline-offset-4 transition-colors hover:text-gold"
                      >
                        {c.label}
                      </a>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </motion.div>
      </div>

      {/* Runaway button rendered in a body portal so it can fly freely across the viewport */}
      {answer === 'none' &&
        escapePos &&
        typeof document !== 'undefined' &&
        createPortal(
          <motion.button
            ref={noRef}
            type="button"
            initial={{ x: escapePos.fromX, y: escapePos.fromY, rotate: 0 }}
            animate={{ x: escapePos.x, y: escapePos.y, rotate: escapePos.rot }}
            transition={{ type: 'spring', stiffness: 460, damping: 24 }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') dodge(e.clientX, e.clientY)
            }}
            onPointerDown={(e) => {
              e.preventDefault()
              dodge(e.clientX, e.clientY)
            }}
            onClick={(e) => {
              e.preventDefault()
              dodge(e.clientX, e.clientY)
            }}
            onFocus={() => dodge()}
            style={{ width: escapePos.w }}
            className="btn-ghost glass-strong fixed left-0 top-0 z-[75] select-none backdrop-blur-md"
          >
            {content.finale.thinkButton}
          </motion.button>,
          document.body,
        )}

      {/* Footer */}
      <footer className="relative z-10 mt-16 pb-safe text-xs text-white/55 sm:text-sm">
        <p>
          {content.footer}{' '}
          <span className="font-display font-medium text-white/85">{content.senderName}</span>
        </p>
      </footer>
    </section>
  )
}
