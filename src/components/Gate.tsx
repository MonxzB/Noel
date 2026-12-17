import { motion } from 'framer-motion'
import { useState } from 'react'
import { content } from '../content'
import { useApp } from '../context/AppContext'
import { emitSparkles } from '../lib/events'
import { requestGyroPermission } from '../lib/pointer'

function GiftBox({ opening }: { opening: boolean }) {
  return (
    <div className="relative h-40 w-40 sm:h-48 sm:w-48" style={{ animation: opening ? undefined : 'gift-float 4s ease-in-out infinite' }}>
      {/* glow */}
      <div
        className="absolute -inset-12 rounded-full blur-2xl"
        style={{
          background: 'radial-gradient(circle, rgba(255,209,102,0.55), rgba(255,77,109,0.35) 45%, transparent 70%)',
          animation: 'glow-pulse 3s ease-in-out infinite',
        }}
      />
      {/* light beam when opening */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[30%] h-[420px] w-[420px] rounded-full"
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
      {/* box body */}
      <div
        className="absolute bottom-0 left-[8%] right-[8%] h-[62%] overflow-hidden rounded-[18px]"
        style={{
          background: 'linear-gradient(160deg, #ff6b85, #ff4d6d 40%, #c2184b)',
          boxShadow: '0 20px 50px -12px rgba(255,77,109,0.7), inset 0 2px 0 rgba(255,255,255,0.35)',
        }}
      >
        <div className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" style={{ background: 'linear-gradient(90deg,#f5b942,#ffe29a,#f5b942)' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(120deg, rgba(255,255,255,0.25), transparent 40%)' }} />
      </div>
      {/* lid */}
      <motion.div
        className="absolute left-0 right-0 top-[26%] h-[18%]"
        animate={opening ? { y: -160, rotate: -28, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.3, 0.9, 0.4, 1] }}
      >
        <div
          className="absolute inset-0 rounded-[14px]"
          style={{ background: 'linear-gradient(160deg, #ff7f96, #ff4d6d 50%, #d61f55)', boxShadow: '0 6px 16px rgba(0,0,0,0.35)' }}
        >
          <div className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" style={{ background: 'linear-gradient(90deg,#f5b942,#ffe29a,#f5b942)' }} />
        </div>
        {/* bow */}
        <div className="absolute -top-[46%] left-1/2 h-[90%] w-[60%] -translate-x-1/2">
          <span className="absolute left-[4%] top-[10%] h-[80%] w-[44%] -rotate-[25deg] rounded-[50%_50%_40%_60%] border-[6px] border-gold" />
          <span className="absolute right-[4%] top-[10%] h-[80%] w-[44%] rotate-[25deg] rounded-[50%_50%_60%_40%] border-[6px] border-gold" />
          <span className="absolute left-1/2 top-[45%] h-4 w-4 -translate-x-1/2 rounded-full bg-gold shadow-[0_0_12px_#ffd166]" />
        </div>
      </motion.div>
    </div>
  )
}

/** Opening gate: dark screen, glowing gift, "Connect Heart". */
export default function Gate() {
  const { enter, startMusic, reduceMotion } = useApp()
  const [opening, setOpening] = useState(false)

  const connect = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (opening) return
    startMusic() // must be inside the gesture
    void requestGyroPermission()
    const r = e.currentTarget.getBoundingClientRect()
    emitSparkles({ x: r.left + r.width / 2, y: r.top + r.height / 2, count: 40, power: 380, colors: ['#ffd166', '#ff8fab', '#ffffff'] })
    setOpening(true)
    window.setTimeout(enter, reduceMotion ? 200 : 1100)
  }

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden px-6 text-center"
      style={{ background: 'radial-gradient(90% 70% at 50% 45%, #10143a 0%, #050816 65%, #02030a 100%)' }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08, filter: 'blur(12px)' }}
      transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
      role="dialog"
      aria-label="Màn hình mở quà"
    >
      <motion.div
        className="chip mb-10"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <span className="h-2 w-2 rounded-full bg-emerald shadow-[0_0_10px_#2dd4a7]" />
        {content.hero.eyebrow}
      </motion.div>

      <GiftBox opening={opening} />

      <motion.p
        className="mt-12 font-body text-lg text-white/75 sm:text-xl"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: opening ? 0 : 1, y: 0 }}
        transition={{ delay: opening ? 0 : 0.4, duration: 0.7 }}
      >
        {content.gate.line}
      </motion.p>
      <motion.p
        className="text-gradient mt-1 max-w-full break-words px-2 font-hand text-5xl font-bold leading-tight sm:text-6xl"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: opening ? 0 : 1, y: 0 }}
        transition={{ delay: opening ? 0 : 0.6, duration: 0.7 }}
      >
        {content.recipientName}
      </motion.p>

      <motion.button
        type="button"
        onClick={connect}
        className="btn-neon mt-10 px-8 text-lg"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: opening ? 0 : 1, y: 0 }}
        transition={{ delay: opening ? 0 : 0.9, duration: 0.6 }}
        whileTap={{ scale: 0.95 }}
        aria-label={`${content.gate.button} — mở món quà và bật nhạc`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6h2c.7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
        </svg>
        {content.gate.button}
      </motion.button>
      <motion.p
        className="mt-4 text-sm text-white/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{ delay: opening ? 0 : 1.3 }}
      >
        {content.gate.hint}
      </motion.p>
    </motion.div>
  )
}
