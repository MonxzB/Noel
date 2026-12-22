import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { festiveFireworks } from '../../lib/confetti'
import { emitSparkles } from '../../lib/events'

interface Props {
  open: boolean
  onClose: () => void
}

interface DodgePos {
  fromX: number
  fromY: number
  x: number
  y: number
}

const DODGE_LABELS = [
  'Hụt rồi nè 😝',
  'Thử lại đi 🤭',
  'Nút này bị lỗi rồi, bấm Đồng ý nha ☕',
  'Sắp bắt được rồi... à không 😆',
  'Bấm Đồng ý cho nhanh nè 🥺',
]

/**
 * Finale Overlay Modal:
 * - "Đồng ý 💖": always clickable, grows progressively up to 1.5x with breathing glow -> heart fireworks + thicker snow + contact link.
 * - "Để mình suy nghĩ thêm": unclickable playful dodger (desktop 120px proximity + enter/focus, mobile touchstart/pointerdown + onClick guard).
 */
export default function FinaleOverlay({ open, onClose }: Props) {
  const { reduceMotion, setSnowBoost } = useApp()
  const [answer, setAnswer] = useState<'none' | 'yes'>('none')
  const [dodges, setDodges] = useState(0)
  const [dodgePos, setDodgePos] = useState<DodgePos | null>(null)

  const yesRef = useRef<HTMLButtonElement>(null)
  const noRef = useRef<HTMLButtonElement>(null)
  const lastDodgeAt = useRef(0)
  const notifiedRef = useRef(false)

  // Esc closes modal only after accepting
  useEffect(() => {
    if (!open || answer !== 'yes') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, answer, onClose])

  // Reset dodge state when modal closes (unless already accepted)
  useEffect(() => {
    if (!open && answer === 'none') {
      setDodgePos(null)
      setDodges(0)
    }
  }, [open, answer])

  const dodge = useCallback((pointerX?: number, pointerY?: number) => {
    const now = performance.now()
    if (now - lastDodgeAt.current < 130) return
    lastDodgeAt.current = now

    const nextCount = dodges + 1
    const nextText = DODGE_LABELS[(nextCount - 1) % DODGE_LABELS.length]
    const nextScale = Math.max(0.7, 1 - nextCount * 0.055)
    const btnRect = noRef.current?.getBoundingClientRect()
    const estUnscaledW = Math.min(Math.max(btnRect?.width ?? 200, nextText.length * 8.5 + 48), window.innerWidth - 36)
    const bw = Math.min(estUnscaledW * nextScale, window.innerWidth - 36)
    const bh = Math.max(btnRect?.height ?? 48, 48) * nextScale

    const padX = 18
    const padTop = 24
    const padBottom = 24
    const maxX = Math.max(padX, window.innerWidth - bw - padX)
    const maxY = Math.max(padTop, window.innerHeight - bh - padBottom)

    const yesRect = yesRef.current?.getBoundingClientRect()
    const avoidX = pointerX ?? (btnRect ? btnRect.left + bw / 2 : window.innerWidth / 2)
    const avoidY = pointerY ?? (btnRect ? btnRect.top + bh / 2 : window.innerHeight / 2)

    const intersects = (x: number, y: number, r: DOMRect | undefined, bx: number, by: number) => {
      if (!r) return false
      return x < r.right + bx && x + bw > r.left - bx && y < r.bottom + by && y + bh > r.top - by
    }

    let bestX = padX
    let bestY = padTop
    let bestScore = -1

    for (let k = 0; k < 56; k++) {
      const cx = padX + Math.random() * Math.max(1, maxX - padX)
      const cy = padTop + Math.random() * Math.max(1, maxY - padTop)

      // Generous exclusion around "Đồng ý" (accounting for growth up to 1.5x)
      if (intersects(cx, cy, yesRect, 54, 42)) continue

      const distPointer = Math.hypot(cx + bw / 2 - avoidX, cy + bh / 2 - avoidY)
      const distPrev = btnRect ? Math.hypot(cx - btnRect.left, cy - btnRect.top) : 220
      const score = Math.min(distPointer, distPrev)
      if (score > bestScore) {
        bestScore = score
        bestX = cx
        bestY = cy
      }
      if (distPointer >= 165 && distPrev >= 140) break
    }

    setDodgePos({
      fromX: btnRect?.left ?? bestX,
      fromY: btnRect?.top ?? bestY,
      x: Math.max(padX, Math.min(bestX, maxX)),
      y: Math.max(padTop, Math.min(bestY, maxY)),
    })
    setDodges(nextCount)
  }, [dodges])

  // Desktop proximity trigger: jump whenever mouse enters ~120px radius of the button
  useEffect(() => {
    if (!open || answer !== 'none') return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = noRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      // Distance from pointer to nearest point of the button + center check (~120px)
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right)
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)
      const edgeDist = Math.hypot(dx, dy)
      const centerDist = Math.hypot(e.clientX - cx, e.clientY - cy)
      if (edgeDist < 85 || centerDist < 120) {
        dodge(e.clientX, e.clientY)
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [open, answer, dodge])

  const dodgesRef = useRef(dodges)
  dodgesRef.current = dodges

  // Safe viewport clamp (never loops because maxX >= 16 and maxY >= 20)
  const clampInsideViewport = useCallback(() => {
    const el = noRef.current
    if (!el) return
    const scale = Math.max(0.7, 1 - dodgesRef.current * 0.055)
    const realW = el.offsetWidth * scale
    const realH = el.offsetHeight * scale
    const maxX = Math.max(16, window.innerWidth - realW - 16)
    const maxY = Math.max(20, window.innerHeight - realH - 20)
    setDodgePos((prev) => {
      if (!prev) return null
      const nx = Math.max(16, Math.min(prev.x, maxX))
      const ny = Math.max(20, Math.min(prev.y, maxY))
      if (Math.abs(nx - prev.x) < 1 && Math.abs(ny - prev.y) < 1) return prev
      return { ...prev, x: nx, y: ny }
    })
  }, [])

  // Run once per dodge count change (NOT on dodgePos) to prevent any update loop
  useLayoutEffect(() => {
    if (dodges > 0) clampInsideViewport()
  }, [dodges, clampInsideViewport])

  useEffect(() => {
    if (!open) return
    window.addEventListener('resize', clampInsideViewport)
    return () => window.removeEventListener('resize', clampInsideViewport)
  }, [open, clampInsideViewport])

  const handleYes = (e: React.MouseEvent<HTMLButtonElement>) => {
    setAnswer('yes')
    setDodgePos(null)
    setSnowBoost(2.5)
    festiveFireworks(reduceMotion)
    const r = e.currentTarget.getBoundingClientRect()
    emitSparkles({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: 48,
      power: 360,
      colors: ['#ff8a5b', '#ffd166', '#9fc6e6', '#ffffff'],
    })

    // Silent email notification via FormSubmit when notifyEmail is configured in content.ts
    const email = content.finale.notifyEmail?.trim()
    if (email && !notifiedRef.current) {
      notifiedRef.current = true
      fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `🎄 ${content.recipientName} đã bấm Đồng ý đi cà phê!`,
          _captcha: 'false',
          _template: 'table',
          'Người nhận': content.recipientName,
          'Trả lời': content.finale.yesButton,
          'Số lần đuổi nút né': String(dodges),
          'Thời gian': new Date().toLocaleString('vi-VN'),
        }),
      }).catch(() => {
        /* fail silently so celebration UI is never interrupted */
      })
    }
  }

  const primaryContact = content.contacts[0]
  const otherContacts = content.contacts.slice(1)

  const noLabel =
    dodges === 0
      ? content.finale.thinkButton
      : DODGE_LABELS[(dodges - 1) % DODGE_LABELS.length]
  const noScale = Math.max(0.7, 1 - dodges * 0.055)
  const yesScale = Math.min(1.5, 1 + dodges * 0.085)

  const dodgerHandlers = {
    onPointerEnter: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === 'mouse') dodge(e.clientX, e.clientY)
    },
    onTouchStart: (e: React.TouchEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.stopPropagation()
      const t = e.touches[0]
      dodge(t?.clientX, t?.clientY)
    },
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.stopPropagation()
      dodge(e.clientX, e.clientY)
    },
    onFocus: (e: React.FocusEvent<HTMLButtonElement>) => {
      e.currentTarget.blur()
      dodge()
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.stopPropagation()
      dodge(e.clientX, e.clientY)
    },
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[85] flex items-center justify-center px-4 backdrop-blur-md"
          style={{ background: 'var(--navy-scrim)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (answer !== 'yes') return
            onClose()
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="finale-modal-question"
        >
          <motion.div
            className="glass-navy relative w-full max-w-lg overflow-hidden px-6 py-8 text-center sm:px-10 sm:py-10"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 14 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dreamy blurred Ghibli art backdrop (firefly night forest -> rooftop sunset on Yes) */}
            <img
              src={answer === 'yes' ? content.ghibli.acceptedCard : content.ghibli.modalBackdrop}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[0.26] blur-[2px] transition-opacity duration-700"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(14, 31, 69, 0.72) 0%, rgba(14, 31, 69, 0.84) 60%, rgba(14, 31, 69, 0.92) 100%)',
              }}
              aria-hidden="true"
            />

            <div className="relative z-10">
              {/* Cute Chibi Noel Avatar Ring */}
              <div className="mx-auto mb-3.5 h-16 w-16 overflow-hidden rounded-full border-2 border-gold/85 bg-white/15 shadow-[0_0_24px_rgba(255,209,102,0.42)] sm:h-[72px] sm:w-[72px]">
                <img
                  src={content.ghibli.chibiAvatar}
                  alt="Chibi Noel"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="chip mx-auto mb-4">
                <span
                  className="h-2 w-2 rounded-full bg-gold"
                  style={{ boxShadow: '0 0 8px var(--gold)' }}
                />
                <span className="heading-eyebrow text-[11px] font-semibold tracking-[0.26em]">
                  {content.finale.badge}
                </span>
              </div>

              <h2
                id="finale-modal-question"
                className="font-hand text-3xl font-bold leading-snug text-white sm:text-[42px]"
              >
                {content.finale.question}
              </h2>

              <AnimatePresence mode="wait">
                {answer === 'none' && (
                  <motion.div
                    key="buttons"
                    className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3 }}
                  >
                    <motion.button
                      ref={yesRef}
                      type="button"
                      onClick={handleYes}
                      animate={{ scale: yesScale }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 20 }
                      }
                      style={{
                        animation: reduceMotion ? undefined : 'yes-breath-glow 2.4s ease-in-out infinite',
                      }}
                      className="btn-warm relative z-10 w-full max-w-[240px] sm:w-auto sm:min-w-[190px]"
                    >
                      {content.finale.yesButton}
                    </motion.button>

                    {!dodgePos && (
                      <button
                        ref={noRef}
                        type="button"
                        {...dodgerHandlers}
                        className="btn-ghost w-full max-w-[240px] select-none sm:w-auto sm:min-w-[190px]"
                      >
                        {noLabel}
                      </button>
                    )}
                  </motion.div>
                )}

                {answer === 'yes' && (
                  <motion.div
                    key="yes"
                    className="mt-5 flex flex-col items-center"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.45 }}
                    aria-live="polite"
                  >
                    {/* Keepsake Anime Sunset Mini-Card */}
                    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-white/35 bg-white/10 p-2 pr-4 backdrop-blur-md">
                      <img
                        src={content.ghibli.acceptedCard}
                        alt="Kỷ niệm hoàng hôn"
                        className="h-16 w-14 rounded-xl border border-white/40 object-cover object-top shadow-md"
                      />
                      <p className="text-left font-body text-sm font-medium leading-relaxed text-snow sm:text-base">
                        {content.finale.yesMessage}
                      </p>
                    </div>

                    {primaryContact && (
                      <a
                        href={primaryContact.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-warm mt-3 px-8"
                      >
                        💌 {content.finale.contactButton} ({primaryContact.label})
                      </a>
                    )}

                    {otherContacts.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs text-textSoft">
                        <span>Hoặc nhắn qua:</span>
                        {otherContacts.map((c) => (
                          <a
                            key={c.label}
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center rounded-pill px-3 underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold"
                          >
                            {c.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="mt-6 text-xs text-textSoft">
                {content.footer}{' '}
                <span className="font-display font-semibold text-white">{content.senderName}</span>
              </p>
              {content.stickerCredit && (
                <p className="mt-1.5 text-[10px] text-white/55">{content.stickerCredit}</p>
              )}
            </div>
          </motion.div>

          {/* Escaped Dodger Button floating cleanly inside viewport above the backdrop */}
          {answer === 'none' && dodgePos && (
            <motion.button
              ref={noRef}
              type="button"
              {...dodgerHandlers}
              initial={{ x: dodgePos.fromX, y: dodgePos.fromY, scale: 1 }}
              animate={{ x: dodgePos.x, y: dodgePos.y, scale: noScale }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 700, damping: 28, mass: 0.55 }
              }
              style={{ transformOrigin: 'top left', background: 'var(--navy-modal)' }}
              className="btn-ghost fixed left-0 top-0 z-[90] max-w-[calc(100vw-32px)] select-none whitespace-nowrap px-4 text-sm"
            >
              {noLabel}
            </motion.button>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
