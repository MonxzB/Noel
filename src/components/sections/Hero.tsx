import { motion } from 'framer-motion'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { useCountdown } from '../../hooks/useMisc'
import { scrollToEl } from '../../lib/scroll'
import SplitText from '../SplitText'
import TreeHero from '../tree/TreeHero'

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="glass flex min-w-[60px] flex-col items-center px-2.5 py-2 sm:min-w-[82px] sm:px-4 sm:py-3">
      <span className="tabular font-display text-xl font-bold text-white sm:text-3xl">
        {String(value).padStart(2, '0')}
      </span>
      <span className="mt-0.5 text-[10px] uppercase tracking-wider text-white/55 sm:text-[11px]">{label}</span>
    </div>
  )
}

export default function Hero() {
  const { entered } = useApp()
  const cd = useCountdown(content.targetDate)

  const scrollNext = () => {
    scrollToEl(document.getElementById('interactive-tree'))
  }

  return (
    <section
      id="hero"
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-between overflow-hidden px-4 pb-10 pt-safe sm:px-8"
    >
      {/* Top Web3 decorative status bar */}
      <motion.header
        className="z-10 mt-2 flex w-full max-w-5xl items-center justify-between gap-2"
        initial={{ opacity: 0, y: -12 }}
        animate={entered ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.7, delay: 0.15 }}
      >
        <div className="chip">
          <span className="h-2 w-2 rounded-full bg-emerald shadow-[0_0_8px_#2dd4a7]" />
          <span className="truncate">{content.hero.brand}</span>
        </div>
        <div className="chip text-gold">
          <span aria-hidden="true">✦</span>
          <span>{content.hero.loveBadge}</span>
        </div>
      </motion.header>

      {/* Center: 3D/2D Point-Cloud Tree + Split-Text Heading */}
      <div className="relative my-auto flex w-full max-w-4xl flex-col items-center py-2 text-center sm:py-4">
        {/* Tree stage */}
        <div className="relative h-[34dvh] min-h-[225px] max-h-[450px] w-full max-w-[560px] sm:h-[42dvh] sm:min-h-[300px]">
          <TreeHero />
        </div>

        {/* Heading */}
        <h1 className="z-10 mt-1 max-w-full px-1">
          <SplitText
            text={content.hero.greeting}
            play={entered}
            delay={0.25}
            className="block font-display text-3xl font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(255,209,102,0.22)] sm:text-5xl lg:text-6xl"
          />
          <SplitText
            text={content.recipientName}
            play={entered}
            delay={0.85}
            stagger={0.055}
            className="mt-1 block font-hand text-4xl font-bold leading-tight sm:text-6xl lg:text-7xl"
            charClassName="text-gradient"
          />
        </h1>

        {/* Chain badge */}
        <motion.div
          className="z-10 mt-3 flex flex-wrap items-center justify-center gap-2 sm:mt-4"
          initial={{ opacity: 0, y: 12 }}
          animate={entered ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 1.25, duration: 0.6 }}
        >
          <span className="chip whitespace-nowrap border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] sm:px-4 sm:py-1.5 sm:text-sm">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold shadow-[0_0_8px_#ffd166]" />
            <span>{content.hero.chainBadge}</span>
          </span>
        </motion.div>

        {/* Countdown */}
        <motion.div
          className="z-10 mt-4 w-full max-w-md sm:mt-6"
          initial={{ opacity: 0, y: 16 }}
          animate={entered ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 1.45, duration: 0.65 }}
        >
          {cd.done ? (
            <div className="glass inline-flex items-center gap-2.5 px-6 py-3.5 font-display text-lg font-bold text-gold sm:text-xl">
              {content.hero.christmasToday}
            </div>
          ) : (
            <div>
              <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-white/55 sm:mb-2.5 sm:text-xs">
                {content.hero.countdownLabel}
              </p>
              <div className="flex items-center justify-center gap-1.5 sm:gap-3" role="timer" aria-live="off">
                <TimeBox value={cd.days} label="Ngày" />
                <TimeBox value={cd.hours} label="Giờ" />
                <TimeBox value={cd.minutes} label="Phút" />
                <TimeBox value={cd.seconds} label="Giây" />
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Scroll hint */}
      <motion.button
        type="button"
        onClick={scrollNext}
        className="z-10 flex min-h-[44px] flex-col items-center gap-1.5 px-4 py-1 text-xs font-medium tracking-wider text-white/60 transition-colors hover:text-white"
        initial={{ opacity: 0 }}
        animate={entered ? { opacity: 1 } : undefined}
        transition={{ delay: 1.8 }}
        aria-label="Cuộn xuống cây thông tương tác"
      >
        <span>{content.hero.scrollHint}</span>
        <motion.svg
          viewBox="0 0 24 24"
          className="h-5 w-5 text-gold"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ y: [0, 5, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </motion.svg>
      </motion.button>
    </section>
  )
}
