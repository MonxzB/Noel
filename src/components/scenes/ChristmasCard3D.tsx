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
 * 3D book-opening Christmas card:
 * - Closed: ornate red cover with gold filigree & "WE WISH YOU A Merry Christmas"
 * - Open: cream-paper spread with 2 rotated polaroids on left + typewriter Vietnamese letter on right
 */
export default function ChristmasCard3D({ open, onClose }: Props) {
  const { reduceMotion } = useApp()
  const fullLines = [
    ...content.scene1.letterParagraphs,
    `${content.scene1.letterSignOffPrefix} ${content.senderName}`,
  ]
  const totalChars = fullLines.reduce((sum, l) => sum + l.length, 0)
  const [typed, setTyped] = useState(0)

  // Start typewriter shortly after cover flips open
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

  // Esc key closes card
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Compute sliced typewriter paragraphs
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
      {/* Backdrop click closes */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng thiệp"
        className="absolute inset-0 cursor-pointer bg-black/30"
      />

      {/* Book wrapper: shifts half-page right when opened so the 2-page spread stays dead-center */}
      <motion.div
        className="relative z-10 cursor-pointer select-none"
        style={{ perspective: '1400px' }}
        initial={{ scale: 0.32, opacity: 0, y: 12 }}
        animate={{
          scale: 1,
          opacity: 1,
          y: 0,
        }}
        exit={{ scale: 0.28, opacity: 0, y: 16 }}
        transition={{ duration: reduceMotion ? 0.2 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        onClick={onClose}
      >
        <motion.div
          className="preserve-3d relative h-[350px] w-[176px] sm:h-[395px] sm:w-[252px] md:h-[420px] md:w-[280px]"
          animate={{ x: open ? '50%' : '0%' }}
          transition={{ duration: reduceMotion ? 0.15 : 0.9, ease: [0.32, 0.72, 0, 1] }}
        >
          {/* RIGHT PAGE (Stationary cream base with typewriter letter) */}
          <div
            className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-r-xl border border-[#d6b370]/60 p-2.5 text-left shadow-[0_18px_45px_rgba(0,0,0,0.55)] sm:p-5"
            style={{
              background: 'linear-gradient(135deg, #fffdf7 0%, #f9efd9 100%)',
              boxShadow: 'inset 10px 0 18px -12px rgba(120,70,20,0.28), 0 18px 45px rgba(0,0,0,0.5)',
            }}
          >
            {/* Delicate inner gold border */}
            <div className="pointer-events-none absolute inset-1.5 rounded-r-lg border border-[#d4a84f]/40 sm:inset-2.5" />

            <div className="relative z-10 flex h-full flex-col justify-between">
              <h3 className="font-hand text-[17px] font-bold leading-snug text-[#9f1239] sm:text-xl md:text-2xl">
                {content.scene1.letterTitlePrefix} {content.recipientName}
              </h3>

              <div className="my-1.5 flex-1 space-y-1.5 overflow-hidden font-body text-[10px] leading-[1.45] text-[#4a2626] sm:my-3 sm:space-y-2.5 sm:text-xs md:text-[13px]">
                {renderedLines.slice(0, -1).map((txt, idx) => (
                  <p key={idx} className="min-h-[1em]">
                    {txt}
                  </p>
                ))}
              </div>

              <p className="border-t border-[#d4a84f]/30 pt-1.5 font-hand text-sm font-bold text-[#be123c] sm:pt-2 sm:text-lg md:text-xl">
                {renderedLines[renderedLines.length - 1]}
                {typed < totalChars && open && (
                  <span className="ml-0.5 inline-block h-3.5 w-[1.5px] animate-pulse bg-[#be123c] align-middle" />
                )}
              </p>
            </div>
          </div>

          {/* FLIPPING COVER / LEFT PAGE */}
          <motion.div
            className="preserve-3d absolute inset-0 origin-left"
            initial={{ rotateY: 0 }}
            animate={{ rotateY: open ? -178 : 0 }}
            transition={{ duration: reduceMotion ? 0.15 : 1.05, ease: [0.32, 0.72, 0, 1] }}
          >
            {/* FRONT COVER (Ornate crimson & gold) */}
            <div
              className="backface-hidden absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-[#f3c669] p-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
              style={{
                background: 'radial-gradient(circle at 35% 25%, #d61b48 0%, #9b0b2c 60%, #6d061e 100%)',
              }}
            >
              {/* Ornate gold double frame */}
              <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-[#ffd166]/65" />
              <div className="pointer-events-none absolute inset-3.5 rounded-md border border-[#ffd166]/35" />
              {/* Corner flourishes */}
              <span className="pointer-events-none absolute left-4 top-4 text-xs text-gold/80">✦</span>
              <span className="pointer-events-none absolute right-4 top-4 text-xs text-gold/80">✦</span>
              <span className="pointer-events-none absolute bottom-4 left-4 text-xs text-gold/80">✦</span>
              <span className="pointer-events-none absolute bottom-4 right-4 text-xs text-gold/80">✦</span>

              <span className="mb-2 text-lg text-gold sm:text-2xl" aria-hidden="true">
                ✶
              </span>
              <p className="font-display text-[9px] font-semibold tracking-[0.26em] text-[#ffe6a3] sm:text-xs">
                {content.scene1.cardCoverTop}
              </p>
              <p
                className="mt-2 font-script text-3xl leading-tight text-[#ffe28a] sm:text-5xl"
                style={{ textShadow: '0 2px 14px rgba(255, 209, 102, 0.55)' }}
              >
                {content.scene1.cardCoverScript}
              </p>
              <div className="mt-3 h-px w-16 bg-gradient-to-r from-transparent via-[#ffd166] to-transparent" />
              <p className="mt-2 font-hand text-sm text-[#fff0c4] sm:text-base">{content.recipientName}</p>
            </div>

            {/* BACK OF COVER = LEFT INTERIOR PAGE (2 rotated polaroids) */}
            <div
              className="backface-hidden absolute inset-0 flex flex-col items-center justify-center gap-2.5 overflow-hidden rounded-l-xl border border-[#d6b370]/60 p-2.5 sm:gap-3.5 sm:p-4"
              style={{
                transform: 'rotateY(180deg)',
                background: 'linear-gradient(225deg, #fffdf7 0%, #f8edd6 100%)',
                boxShadow: 'inset -10px 0 18px -12px rgba(120,70,20,0.28)',
              }}
            >
              <div className="pointer-events-none absolute inset-1.5 rounded-l-lg border border-[#d4a84f]/40 sm:inset-2.5" />

              {content.photos.slice(0, 2).map((p, i) => {
                const label = content.scene1.cardLeftCaptions[i] ?? 'Merry Christmas'
                return (
                  <div
                    key={p.src}
                    className="relative z-10 w-[78%] rounded-[3px] bg-white p-1.5 pb-4 shadow-[0_6px_16px_rgba(60,20,20,0.22)] sm:w-[76%] sm:p-2 sm:pb-5"
                    style={{ transform: `rotate(${i === 0 ? -4.5 : 4}deg)` }}
                  >
                    {/* Tape piece */}
                    <span
                      className="pointer-events-none absolute -top-2 left-1/2 h-3 w-8 -translate-x-1/2 rotate-2 bg-amber-100/75 shadow-sm"
                      aria-hidden="true"
                    />
                    <div className="aspect-[4/4.2] w-full overflow-hidden rounded-[2px]">
                      <PhotoArtwork src={p.src} alt={p.caption} fallbackTheme={i} />
                    </div>
                    <p className="mt-1 text-center font-script text-sm leading-none text-[#881337] sm:mt-1.5 sm:text-lg">
                      {label}
                    </p>
                  </div>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Subtle tap-to-close hint */}
      {open && (
        <motion.p
          className="relative z-10 mt-6 rounded-full bg-black/35 px-4 py-1.5 text-xs text-[#ffe8b3] backdrop-blur-sm sm:text-sm"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          {content.scene1.cardTapCloseHint}
        </motion.p>
      )}
    </div>
  )
}
