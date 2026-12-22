import { motion } from 'framer-motion'
import { useState } from 'react'
import { content } from '../content'
import { useApp } from '../context/AppContext'
import { emitSparkles } from '../lib/events'
import { requestGyroPermission } from '../lib/pointer'
import Background from './background/Background'
import GlassCard from './ui/GlassCard'

function GiftBox({ opening }: { opening: boolean }) {
  return (
    <div
      className="relative h-36 w-36 sm:h-44 sm:w-44"
      style={{ animation: opening ? undefined : 'gift-float 4s ease-in-out infinite' }}
    >
      {/* Cool moonlit + warm golden glow */}
      <div
        className="absolute -inset-12 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255,209,102,0.5), rgba(207,230,255,0.35) 48%, transparent 72%)',
          animation: 'glow-pulse 3s ease-in-out infinite',
        }}
      />
      {/* Light beam when opening */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[30%] h-[400px] w-[400px] rounded-full"
        style={{
          x: '-50%',
          y: '-50%',
          background:
            'repeating-conic-gradient(from 0deg, rgba(255,232,170,0.55) 0deg 6deg, transparent 6deg 18deg)',
          WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 65%)',
          maskImage: 'radial-gradient(circle, #000 0%, transparent 65%)',
        }}
        initial={{ opacity: 0, scale: 0.2 }}
        animate={opening ? { opacity: 1, scale: 1.4, rotate: 40 } : { opacity: 0, scale: 0.2 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />
      {/* Festive Christmas red gift box body (--christmas-red + --gold ribbon) */}
      <div
        className="absolute bottom-0 left-[8%] right-[8%] h-[62%] overflow-hidden rounded-[18px]"
        style={{
          background: 'linear-gradient(160deg, #e45b52 0%, var(--christmas-red) 48%, #a62b24 100%)',
          boxShadow: 'var(--shadow), inset 0 2px 0 rgba(255,255,255,0.3)',
        }}
      >
        <div
          className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2"
          style={{ background: 'linear-gradient(90deg, #e5b242, var(--gold), #e5b242)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(120deg, rgba(255,255,255,0.22), transparent 42%)' }}
        />
      </div>
      {/* Lid */}
      <motion.div
        className="absolute left-0 right-0 top-[26%] h-[18%]"
        animate={opening ? { y: -160, rotate: -28, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.3, 0.9, 0.4, 1] }}
      >
        <div
          className="absolute inset-0 rounded-[14px]"
          style={{
            background: 'linear-gradient(160deg, #eb6a61 0%, var(--christmas-red) 55%, #b1312a 100%)',
            boxShadow: '0 6px 16px rgba(14, 31, 69, 0.35)',
          }}
        >
          <div
            className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2"
            style={{ background: 'linear-gradient(90deg, #e5b242, var(--gold), #e5b242)' }}
          />
        </div>
        {/* Golden bow */}
        <div className="absolute -top-[46%] left-1/2 h-[90%] w-[60%] -translate-x-1/2">
          <span className="absolute left-[4%] top-[10%] h-[80%] w-[44%] -rotate-[25deg] rounded-[50%_50%_40%_60%] border-[6px] border-gold" />
          <span className="absolute right-[4%] top-[10%] h-[80%] w-[44%] rotate-[25deg] rounded-[50%_50%_60%_40%] border-[6px] border-gold" />
          <span
            className="absolute left-1/2 top-[45%] h-4 w-4 -translate-x-1/2 rounded-full bg-gold"
            style={{ boxShadow: '0 0 12px var(--gold)' }}
          />
        </div>
      </motion.div>
    </div>
  )
}

/** Opening gate: Winter Night Blue sky + glowing gift + frosted card + --teal "Connect Heart" pill. */
export default function Gate({ showSnow = true }: { showSnow?: boolean }) {
  const { enter, startMusic, reduceMotion } = useApp()
  const [opening, setOpening] = useState(false)

  const connect = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (opening) return
    startMusic() // must be inside the gesture
    void requestGyroPermission()
    const r = e.currentTarget.getBoundingClientRect()
    emitSparkles({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: 40,
      power: 380,
      colors: ['#ffd166', '#ffffff', '#9fc6e6', '#2f8a9a'],
    })
    setOpening(true)
    window.setTimeout(enter, reduceMotion ? 200 : 1100)
  }

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden px-5 text-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06, filter: 'blur(12px)' }}
      transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
      role="dialog"
      aria-label="Màn hình mở quà"
    >
      {/* Shared Winter Night Blue Background */}
      <Background variant="sky" showVillage showSnow={showSnow} />

      {/* Center Frosted Navy Glass Card ensures >= 4.5:1 white text contrast across all screens */}
      <GlassCard
        tone="dark"
        wavy
        className="relative z-10 flex w-full max-w-[440px] flex-col items-center px-6 py-8 sm:px-10 sm:py-10"
      >
        <motion.div
          className="chip mb-7"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <span
            className="h-2 w-2 rounded-full bg-gold"
            style={{ boxShadow: '0 0 10px var(--gold)' }}
          />
          <span className="heading-eyebrow text-[11px] font-semibold tracking-[0.28em]">
            {content.hero.eyebrow}
          </span>
        </motion.div>

        <GiftBox opening={opening} />

        <motion.p
          className="mt-8 font-body text-base text-textSoft sm:text-lg"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: opening ? 0 : 1, y: 0 }}
          transition={{ delay: opening ? 0 : 0.4, duration: 0.7 }}
        >
          {content.gate.line}
        </motion.p>
        <motion.p
          className="mt-1 max-w-full break-words px-2 font-hand text-5xl font-bold leading-tight text-white sm:text-6xl"
          style={{ textShadow: '0 4px 18px rgba(14, 31, 69, 0.45)' }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: opening ? 0 : 1, y: 0 }}
          transition={{ delay: opening ? 0 : 0.6, duration: 0.7 }}
        >
          {content.recipientName}
        </motion.p>

        <motion.button
          type="button"
          onClick={connect}
          className="btn-teal mt-8 px-8 text-base sm:text-lg"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: opening ? 0 : 1, y: 0 }}
          transition={{ delay: opening ? 0 : 0.9, duration: 0.6 }}
          whileTap={{ scale: 0.96 }}
          aria-label={`${content.gate.button} — mở món quà và bật nhạc`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6h2c.7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
          </svg>
          {content.gate.button}
        </motion.button>

        <motion.p
          className="mt-4 text-xs text-textSoft sm:text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: opening ? 0 : 1 }}
          transition={{ delay: opening ? 0 : 1.2 }}
        >
          {content.gate.hint}
        </motion.p>
      </GlassCard>
    </motion.div>
  )
}
