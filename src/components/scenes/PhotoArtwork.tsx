import { useState } from 'react'

interface Props {
  src: string
  alt: string
  fallbackTheme?: number
  className?: string
  draggable?: boolean
}

const THEMES = [
  { bg: 'linear-gradient(155deg, #0c1d3d 0%, #1d356b 55%, #3b6ea5 100%)', accent: '#fde68a', icon: 'cocoa' },
  { bg: 'linear-gradient(155deg, #2d0b36 0%, #7d153e 55%, #d94664 100%)', accent: '#ffd166', icon: 'lamp' },
  { bg: 'linear-gradient(155deg, #1b2838 0%, #3a4f66 50%, #7c5c78 100%)', accent: '#ffd166', icon: 'wheel' },
  { bg: 'linear-gradient(155deg, #0b2e28 0%, #115e59 55%, #0f766e 100%)', accent: '#fde047', icon: 'tree' },
  { bg: 'linear-gradient(155deg, #431407 0%, #9a3412 50%, #ea580c 100%)', accent: '#fef08a', icon: 'cake' },
  { bg: 'linear-gradient(155deg, #4c0519 0%, #9f1239 55%, #f43f5e 100%)', accent: '#ffd166', icon: 'gift' },
  { bg: 'linear-gradient(155deg, #172554 0%, #1e40af 55%, #38bdf8 100%)', accent: '#ffffff', icon: 'globe' },
  { bg: 'linear-gradient(155deg, #3b1912 0%, #7c2d12 55%, #c2410c 100%)', accent: '#fef08a', icon: 'hearth' },
  { bg: 'linear-gradient(155deg, #3f0c27 0%, #881337 55%, #e11d48 100%)', accent: '#fde68a', icon: 'gift' },
  { bg: 'linear-gradient(155deg, #1f1b38 0%, #433878 55%, #7e60bf 100%)', accent: '#fef3c7', icon: 'book' },
  { bg: 'linear-gradient(155deg, #1e293b 0%, #334155 55%, #64748b 100%)', accent: '#ffd166', icon: 'book' },
  { bg: 'linear-gradient(155deg, #064e3b 0%, #047857 55%, #10b981 100%)', accent: '#fef08a', icon: 'lamp' },
] as const

function SceneGlyph({ kind, accent }: { kind: (typeof THEMES)[number]['icon']; accent: string }) {
  switch (kind) {
    case 'tree':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill={accent} opacity="0.14" />
          <path d="M60 22 L88 94 H32 Z" fill="#15803d" />
          <path d="M60 22 L80 76 H40 Z" fill="#16a34a" opacity="0.8" />
          <circle cx="52" cy="62" r="4" fill="#f43f5e" />
          <circle cx="68" cy="74" r="4.5" fill={accent} />
          <circle cx="60" cy="48" r="3.5" fill="#fff" />
          <path d="M60 11 l2.5 5.5 6 .6-4.5 4 1.3 5.9L60 24l-5.3 3 1.3-5.9-4.5-4 6-.6z" fill={accent} />
        </svg>
      )
    case 'cocoa':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <path d="M44 32 Q40 22 46 14 M60 30 Q56 20 62 12 M74 34 Q70 24 76 16" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" fill="none" />
          <rect x="30" y="42" width="52" height="48" rx="10" fill="#e11d48" />
          <path d="M82 50 H92 C98 50 98 76 92 76 H82" stroke="#fda4af" strokeWidth="6" fill="none" />
          <ellipse cx="56" cy="44" rx="23" ry="6" fill="#78350f" />
          <circle cx="48" cy="44" r="4" fill="#fff" />
          <circle cx="61" cy="45" r="3.5" fill="#fff" />
          <path d="M46 66 q10 8 20 0" stroke={accent} strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      )
    case 'cake':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <rect x="26" y="64" width="68" height="32" rx="8" fill="#fef3c7" />
          <path d="M26 70 Q38 80 50 70 Q62 80 74 70 Q84 80 94 70 V64 H26 Z" fill="#f43f5e" />
          <circle cx="48" cy="56" r="7" fill="#e11d48" />
          <circle cx="70" cy="56" r="7" fill="#e11d48" />
          <path d="M58 58 L62 44" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="60" cy="98" rx="40" ry="5" fill={accent} opacity="0.5" />
        </svg>
      )
    case 'book':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <rect x="28" y="26" width="64" height="72" rx="6" fill="#be123c" />
          <rect x="34" y="26" width="54" height="72" rx="4" fill="#9f1239" />
          <rect x="32" y="26" width="6" height="72" fill="#881337" />
          <rect x="46" y="42" width="32" height="5" rx="2.5" fill={accent} />
          <rect x="52" y="54" width="20" height="4" rx="2" fill={accent} opacity="0.7" />
          <path d="M72 98 V82 L78 87 L84 82 V98 Z" fill={accent} />
        </svg>
      )
    case 'lamp':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <circle cx="60" cy="40" r="30" fill={accent} opacity="0.28" />
          <rect x="57" y="48" width="6" height="58" fill="#0f172a" />
          <path d="M46 30 H74 L69 50 H51 Z" fill={accent} />
          <path d="M44 30 Q60 18 76 30 Z" fill="#0f172a" />
          <ellipse cx="60" cy="106" rx="22" ry="5" fill="#fff" opacity="0.65" />
        </svg>
      )
    case 'hearth':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <rect x="20" y="34" width="80" height="68" rx="8" fill="#7c2d12" />
          <rect x="14" y="28" width="92" height="10" rx="4" fill="#431407" />
          <path d="M38 102 V62 C38 48 82 48 82 62 V102 Z" fill="#1c1917" />
          <path d="M60 56 C72 70 74 88 60 96 C46 88 48 70 60 56 Z" fill="#f97316" />
          <path d="M60 68 C67 78 67 89 60 95 C53 89 53 78 60 68 Z" fill={accent} />
        </svg>
      )
    case 'globe':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <circle cx="60" cy="54" r="38" fill="#ffffff" fillOpacity="0.14" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" />
          <path d="M60 30 L76 74 H44 Z" fill="#34d399" />
          <circle cx="60" cy="26" r="4" fill={accent} />
          <rect x="36" y="88" width="48" height="12" rx="6" fill="#b45309" />
          <circle cx="44" cy="48" r="2" fill="#fff" />
          <circle cx="76" cy="44" r="2.2" fill="#fff" />
        </svg>
      )
    case 'wheel':
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <circle cx="60" cy="52" r="34" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.85" />
          <circle cx="60" cy="52" r="6" fill={accent} />
          <path d="M60 18 V86 M26 52 H94 M36 28 L84 76 M84 28 L36 76" stroke="#fff" strokeWidth="1.4" opacity="0.55" />
          <path d="M44 102 L60 54 L76 102" stroke="#f8fafc" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 120 120" className="h-[74%] w-[74%]" aria-hidden="true">
          <rect x="28" y="46" width="64" height="50" rx="8" fill="#be123c" />
          <rect x="24" y="36" width="72" height="14" rx="5" fill="#e11d48" />
          <rect x="54" y="36" width="12" height="60" fill={accent} />
          <rect x="28" y="65" width="64" height="10" fill={accent} />
          <circle cx="60" cy="34" r="7" fill={accent} />
        </svg>
      )
  }
}

/** Displays a real photo from public/photos/ or falls back gracefully to a festive illustration. */
export default function PhotoArtwork({ src, alt, fallbackTheme = 0, className = '', draggable = false }: Props) {
  const [failed, setFailed] = useState(!src)
  const theme = THEMES[Math.abs(fallbackTheme) % THEMES.length]

  if (!failed && src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        draggable={draggable}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: theme.bg }}
      role="img"
      aria-label={alt}
    >
      {/* Subtle bokeh circles */}
      <span className="pointer-events-none absolute left-[14%] top-[16%] h-8 w-8 rounded-full bg-white/15 blur-md" />
      <span className="pointer-events-none absolute bottom-[18%] right-[14%] h-10 w-10 rounded-full bg-amber-200/20 blur-lg" />
      <SceneGlyph kind={theme.icon} accent={theme.accent} />
    </div>
  )
}
