import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import PhotoArtwork from './PhotoArtwork'

interface Props {
  open: boolean
  onClose: () => void
}

/**
 * 3D book-opening Christmas card (Winter Night Blue edition):
 * - Closed: deep winter blue & gold filigree cover ("WE WISH YOU A" in Cormorant Garamond + "Merry Christmas" in Great Vibes)
 * - Open: warm cream-paper spread with blue-toned borders & shadows, navy/teal ink, and --teal close chip
 */
export default function ChristmasCard3D({ open, onClose }: Props) {
  const { reduceMotion } = useApp()
  const fullLines = [
    ...content.scene1.letterParagraphs,
    `${content.scene1.letterSignOffPrefix} ${content.senderName}`,
  ]
  const totalChars = fullLines.reduce((sum, l) => sum + l.length, 0)
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    if (!open) {
      setTyped(0)
      return
    }
    if (reduceMotion) {
      setTyped(totalChars)
      return
    }
    let timer: number | undefined
    const startDelay = window.setTimeout(() => {
      timer = window.setInterval(() => {
        setTyped((c) => {
          if (c >= totalChars) {
            if (timer) window.clearInterval(timer)
            return totalChars
          }
          return c + 2
        })
      }, 28)
    }, 550)

    return () => {
      window.clearTimeout(startDelay)
      if (timer) window.clearInterval(timer)
    }
  }, [open, reduceMotion, totalChars])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  let remaining = typed
  const renderedLines = fullLines.map((line) => {
    if (remaining <= 0) return ''
    const take = Math.min(line.length, remaining)
    remaining -= take
    return line.slice(0, take)
  })

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center px-3"
      role="dialog"
      aria-modal="true"
      aria-label="Thiệp chúc mừng Giáng sinh"
    >
      {/* Cool navy scrim backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng thiệp"
        className="absolute inset-0 cursor-pointer backdrop-blur-[4px]"
        style={{ background: 'var(--navy-scrim)' }}
      />

      {/* Book wrapper */}
      <motion.div
        className="relative z-10 cursor-pointer select-none"
        style={{ perspective: '1400px' }}
        initial={{ scale: 0.32, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.28, opacity: 0, y: 16 }}
        transition={{ duration: reduceMotion ? 0.2 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        onClick={onClose}
      >
        <motion.div
          className="preserve-3d relative h-[350px] w-[176px] sm:h-[395px] sm:w-[252px] md:h-[420px] md:w-[280px]"
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ x: open ? '50%' : '0%' }}
          transition={{ duration: reduceMotion ? 0.15 : 0.9, ease: [0.32, 0.72, 0, 1] }}
        >
          {/* RIGHT PAGE (Warm cream paper, cool blue border & shadow, deep navy + teal ink) */}
          <div
            className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-r-xl p-2.5 text-left sm:p-5"
            style={{
              transform: 'translateZ(-1px)',
              background: 'linear-gradient(135deg, var(--paper-top) 0%, var(--paper-bottom) 100%)',
              border: '1.5px solid var(--paper-border)',
              boxShadow: 'inset 10px 0 18px -12px rgba(20, 50, 110, 0.24), var(--shadow)',
            }}
          >
            <div
              className="pointer-events-none absolute inset-1.5 rounded-r-lg sm:inset-2.5"
              style={{ border: '1px solid var(--paper-accent)' }}
            />

            <div className="relative z-10 flex h-full flex-col justify-between">
              <h3 className="font-hand text-[17px] font-bold leading-snug text-navy sm:text-xl md:text-2xl">
                {content.scene1.letterTitlePrefix} {content.recipientName}
              </h3>

              <div className="my-1.5 flex-1 space-y-1.5 overflow-hidden font-body text-[10px] leading-[1.45] text-navy/90 sm:my-3 sm:space-y-2.5 sm:text-xs md:text-[13px]">
                {renderedLines.slice(0, -1).map((txt, idx) => (
                  <p key={idx} className="min-h-[1em]">
                    {txt}
                  </p>
                ))}
              </div>

              <p
                className="pt-1.5 font-hand text-sm font-bold text-teal sm:pt-2 sm:text-lg md:text-xl"
                style={{ borderTop: '1px solid var(--paper-accent)' }}
              >
                {renderedLines[renderedLines.length - 1]}
                {typed < totalChars && open && (
                  <span className="ml-0.5 inline-block h-3.5 w-[1.5px] animate-pulse bg-teal align-middle" />
                )}
              </p>
            </div>
          </div>

          {/* FLIPPING COVER / LEFT PAGE */}
          <motion.div
            className="preserve-3d absolute inset-0 origin-left"
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: open ? -178 : 0 }}
            transition={{ duration: reduceMotion ? 0.15 : 1.05, ease: [0.32, 0.72, 0, 1] }}
          >
            {/* FRONT COVER (Winter Night Blue + gold filigree) */}
            <div
              className="backface-hidden absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-gold/85 p-4 text-center"
              style={{
                transform: 'translateZ(2px)',
                background:
                  'radial-gradient(circle at 35% 25%, var(--sky-mid) 0%, var(--sky-dark-top) 56%, var(--navy) 100%)',
                boxShadow: 'var(--shadow)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-2.5 rounded-lg"
                style={{ border: '1px solid var(--glass-border)' }}
              />
              <div className="pointer-events-none absolute inset-3.5 rounded-md border border-gold/40" />
              <span className="pointer-events-none absolute left-4 top-4 text-xs text-gold/85">✦</span>
              <span className="pointer-events-none absolute right-4 top-4 text-xs text-gold/85">✦</span>
              <span className="pointer-events-none absolute bottom-4 left-4 text-xs text-gold/85">✦</span>
              <span className="pointer-events-none absolute bottom-4 right-4 text-xs text-gold/85">✦</span>

              <span className="mb-2 text-lg text-gold sm:text-2xl" aria-hidden="true">
                ✶
              </span>
              <p className="heading-eyebrow text-[9px] font-semibold text-white/90 sm:text-[11px]">
                {content.scene1.cardCoverTop}
              </p>
              <p
                className="mt-2 font-script text-3xl leading-tight text-gold sm:text-5xl"
                style={{ textShadow: '0 2px 16px rgba(255, 209, 102, 0.55)' }}
              >
                {content.scene1.cardCoverScript}
              </p>
              <div
                className="mt-3 h-px w-16"
                style={{
                  background: 'linear-gradient(90deg, transparent, var(--gold), transparent)',
                }}
              />
              <p className="mt-2 font-hand text-sm text-snow sm:text-base">{content.recipientName}</p>
            </div>

            {/* BACK OF COVER = LEFT INTERIOR PAGE (2 rotated polaroids on cream paper) */}
            <div
              className="backface-hidden absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden rounded-l-xl p-2 sm:gap-2.5 sm:p-3.5"
              style={{
                transform: 'rotateY(180deg) translateZ(2px)',
                background: 'linear-gradient(225deg, var(--paper-top) 0%, var(--paper-bottom) 100%)',
                border: '1.5px solid var(--paper-border)',
                boxShadow: 'inset -10px 0 18px -12px rgba(20, 50, 110, 0.24)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-1.5 rounded-l-lg sm:inset-2.5"
                style={{ border: '1px solid var(--paper-accent)' }}
              />

              {content.scene1.cardLeftPhotos.map((src, i) => {
                const label = content.scene1.cardLeftCaptions[i] ?? 'Merry Christmas'
                return (
                  <div
                    key={src}
                    className="relative z-10 w-[68%] rounded-[3px] bg-white p-1 pb-2.5 sm:w-[68%] sm:p-1.5 sm:pb-3.5"
                    style={{
                      transform: `rotate(${i === 0 ? -4 : 3.5}deg)`,
                      boxShadow: '0 6px 16px rgba(20, 50, 110, 0.22)',
                    }}
                  >
                    <span
                      className="pointer-events-none absolute -top-2 left-1/2 h-2.5 w-7 -translate-x-1/2 rotate-2 shadow-sm"
                      style={{ background: 'rgba(159, 198, 230, 0.65)' }}
                      aria-hidden="true"
                    />
                    <div className="aspect-[4/3.8] w-full overflow-hidden rounded-[2px]">
                      <PhotoArtwork
                        src={src}
                        alt={label}
                        fallbackTheme={i}
                        className="object-top"
                      />
                    </div>
                    <p className="mt-1 text-center font-script text-sm leading-tight text-navy sm:mt-1 sm:text-base">
                      {label}
                    </p>
                  </div>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Tap-to-close --teal chip */}
      {open && (
        <motion.button
          type="button"
          onClick={onClose}
          className="btn-teal relative z-10 mt-6 min-h-[44px] px-5 py-2 text-xs sm:text-sm"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          {content.scene1.cardTapCloseHint}
        </motion.button>
      )}
    </div>
  )
}
