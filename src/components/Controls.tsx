import { useApp } from '../context/AppContext'

function MusicIcon({ on }: { on: boolean }) {
  return on ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
      <path d="M3 3l18 18" />
    </svg>
  )
}

function MotionIcon({ reduced }: { reduced: boolean }) {
  return reduced ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      <circle cx="12" cy="12" r="3" />
      <path d="M4 4l16 16" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
      <path d="M12 2l1.8 5.4L19 9l-5.2 1.6L12 16l-1.8-5.4L5 9l5.2-1.6z" />
      <path d="M19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" opacity=".7" />
    </svg>
  )
}

/** Fixed corner controls: music + reduce motion. */
export default function Controls() {
  const { musicOn, toggleMusic, reduceMotion, toggleReduceMotion } = useApp()
  const base =
    'glass glass-strong grid h-11 w-11 sm:h-12 sm:w-12 place-items-center rounded-full text-white/90 transition-transform hover:scale-105 active:scale-95'
  return (
    <div
      className="fixed z-[70] flex flex-row gap-2 sm:flex-col sm:gap-3"
      style={{ right: 'max(0.75rem, var(--safe-right))', bottom: 'calc(max(0.65rem, var(--safe-bottom)) + 10px)' }}
    >
      <button
        type="button"
        className={base}
        onClick={toggleMusic}
        aria-pressed={musicOn}
        aria-label={musicOn ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
        title={musicOn ? 'Tắt nhạc' : 'Bật nhạc'}
      >
        <span className={musicOn ? 'text-gold' : 'text-white/60'}>
          <MusicIcon on={musicOn} />
        </span>
      </button>
      <button
        type="button"
        className={base}
        onClick={toggleReduceMotion}
        aria-pressed={reduceMotion}
        aria-label={reduceMotion ? 'Bật lại hiệu ứng chuyển động' : 'Giảm hiệu ứng chuyển động'}
        title={reduceMotion ? 'Bật hiệu ứng' : 'Giảm hiệu ứng'}
      >
        <span className={reduceMotion ? 'text-white/60' : 'text-emerald'}>
          <MotionIcon reduced={reduceMotion} />
        </span>
      </button>
    </div>
  )
}
