import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { mintConfetti } from '../../lib/confetti'
import { emitSparkles } from '../../lib/events'
import { pointer, subscribePointer } from '../../lib/pointer'

function NftArt() {
  const [broken, setBroken] = useState(!content.nft.image)
  if (!broken && content.nft.image) {
    return (
      <img
        src={content.nft.image}
        alt={content.nft.name}
        loading="lazy"
        onError={() => setBroken(true)}
        className="h-full w-full object-cover"
      />
    )
  }

  // Fallback artwork: cozy neon winter snowglobe card
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-6 text-center"
      style={{
        background:
          'radial-gradient(circle at 30% 25%, rgba(124,58,237,0.55), transparent 55%), radial-gradient(circle at 80% 75%, rgba(255,77,109,0.45), transparent 55%), linear-gradient(155deg, #0b1033 0%, #070b22 100%)',
      }}
    >
      <svg viewBox="0 0 180 180" className="h-36 w-36 drop-shadow-[0_0_24px_rgba(255,209,102,0.45)]" aria-hidden="true">
        <defs>
          <radialGradient id="globe" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#67e8f9" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ff4d6d" stopOpacity="0.22" />
          </radialGradient>
        </defs>
        <circle cx="90" cy="84" r="64" fill="url(#globe)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        {/* stylized tree inside globe */}
        <path d="M90 38 L120 112 H60 Z" fill="#2dd4a7" fillOpacity="0.85" />
        <path d="M90 38 L112 96 H68 Z" fill="#5eead4" fillOpacity="0.45" />
        <circle cx="80" cy="82" r="3.5" fill="#ff4d6d" />
        <circle cx="101" cy="92" r="3.5" fill="#ffd166" />
        <circle cx="91" cy="68" r="3" fill="#ff8fab" />
        <circle cx="72" cy="100" r="3" fill="#ffd166" />
        <path
          d="M90 25 l2.6 6 6.4.6-4.8 4.2 1.4 6.2L90 38.7 84.4 42l1.4-6.2-4.8-4.2 6.4-.6z"
          fill="#ffd166"
        />
        {/* snow dots */}
        <circle cx="52" cy="68" r="2" fill="#fff" opacity="0.8" />
        <circle cx="128" cy="62" r="2.2" fill="#fff" opacity="0.85" />
        <circle cx="66" cy="48" r="1.6" fill="#fff" opacity="0.7" />
        <circle cx="116" cy="48" r="1.8" fill="#ffd166" opacity="0.9" />
        {/* globe base */}
        <rect x="52" y="138" width="76" height="16" rx="8" fill="#1e244c" stroke="#ffd166" strokeOpacity="0.6" />
        <rect x="64" y="144" width="52" height="4" rx="2" fill="#ffd166" opacity="0.7" />
      </svg>
      <p className="mt-2 font-hand text-2xl text-gold">{content.nft.artTitle}</p>
      <p className="font-display text-[11px] tracking-wide text-white/60">{content.nft.artSub}</p>
    </div>
  )
}

interface Props {
  claimed: boolean
  onClaim: () => void
}

export default function NftCard({ claimed, onClaim }: Props) {
  const { reduceMotion } = useApp()
  const cardRef = useRef<HTMLDivElement>(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })
  const [minting, setMinting] = useState(false)
  const [hovering, setHovering] = useState(false)

  // Gyroscope tilt on mobile when not hovering with mouse
  useEffect(() => {
    if (reduceMotion) return
    return subscribePointer(() => {
      if (hovering || pointer.source !== 'gyro') return
      setTilt({
        rx: -pointer.y * 12,
        ry: pointer.x * 12,
        gx: 50 + pointer.x * 35,
        gy: 50 + pointer.y * 35,
      })
    })
  }, [hovering, reduceMotion])

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    const r = cardRef.current?.getBoundingClientRect()
    if (!r) return
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
    })
  }

  const onLeave = () => {
    setHovering(false)
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })
  }

  const handleClaim = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (minting || claimed) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ox = (rect.left + rect.width / 2) / window.innerWidth
    const oy = (rect.top + rect.height / 2) / window.innerHeight
    setMinting(true)
    window.setTimeout(() => {
      setMinting(false)
      onClaim()
      mintConfetti({ x: ox, y: oy }, reduceMotion)
      emitSparkles({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        count: 42,
        power: 350,
        colors: ['#2dd4a7', '#ffd166', '#ff4d6d', '#a78bfa'],
      })
    }, reduceMotion ? 450 : 1500)
  }

  const attrs = [
    { label: 'Chủ sở hữu', value: content.recipientName },
    { label: 'Độ hiếm', value: content.nft.rarity },
    { label: 'Cảm giác', value: content.nft.vibe },
    { label: 'Mùa', value: content.nft.season },
  ]

  return (
    <section id="nft" className="section flex flex-col items-center">
      <motion.div
        className="mx-auto max-w-xl text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <div className="chip mb-3">
          <span className="h-2 w-2 rounded-full bg-gold shadow-[0_0_8px_#ffd166]" />
          <span>{content.nft.badge}</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{content.nft.name}</h2>
        <p className="mt-2 text-sm text-white/70 sm:text-base">
          Di chuyển chuột hoặc nghiêng điện thoại để xem ánh cầu vồng trên thẻ nhé ✨
        </p>
      </motion.div>

      {/* 3D Perspective Stage */}
      <div className="mt-10 w-full max-w-[380px]" style={{ perspective: '1100px' }}>
        <div
          ref={cardRef}
          onPointerEnter={() => setHovering(true)}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          className="glass glass-strong relative overflow-hidden p-5 transition-transform duration-200 ease-out will-change-transform"
          style={{
            transform: reduceMotion
              ? undefined
              : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Interactive holographic rainbow sheen */}
          <div
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] opacity-40 mix-blend-color-dodge transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.65), rgba(255,77,109,0.28) 25%, rgba(255,209,102,0.28) 45%, rgba(45,212,167,0.3) 65%, rgba(167,139,250,0.35) 85%, transparent 100%)`,
            }}
            aria-hidden="true"
          />
          {/* Periodic sweeping rainbow glare */}
          {!reduceMotion && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 opacity-25 mix-blend-screen"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(255,77,109,0.5), rgba(255,209,102,0.7), rgba(45,212,167,0.6), rgba(196,181,253,0.5), transparent)',
                animation: 'holo-sweep 6s ease-in-out infinite',
              }}
              aria-hidden="true"
            />
          )}

          {/* Art frame */}
          <div className="relative z-10 aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15">
            <NftArt />
          </div>

          {/* Card title */}
          <div className="relative z-10 mt-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-white">{content.nft.name}</h3>
            {claimed && (
              <span className="rounded-full bg-emerald/20 px-2.5 py-0.5 font-display text-xs font-medium text-emerald">
                {content.nft.ownedBadge}
              </span>
            )}
          </div>

          {/* Attributes grid */}
          <dl className="relative z-10 mt-4 grid grid-cols-2 gap-2.5 text-left">
            {attrs.map((a) => (
              <div
                key={a.label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2"
              >
                <dt className="text-[10px] uppercase tracking-wider text-white/45">{a.label}</dt>
                <dd className="mt-0.5 truncate font-display text-xs font-medium text-white/95 sm:text-sm">
                  {a.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Claim button */}
          <div className="relative z-10 mt-5">
            <button
              type="button"
              onClick={handleClaim}
              disabled={minting || claimed}
              className={`w-full ${
                claimed
                  ? 'btn-ghost border border-emerald/40 bg-emerald/15 text-emerald'
                  : 'btn-neon'
              }`}
              aria-live="polite"
            >
              {minting ? (
                <>
                  <span
                    className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                    style={{ animation: 'spin-slow 0.8s linear infinite' }}
                    aria-hidden="true"
                  />
                  <span>{content.nft.mintingText}</span>
                </>
              ) : claimed ? (
                <>
                  <span aria-hidden="true">✓</span>
                  <span>{content.nft.mintedText}</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">✦</span>
                  <span>{content.nft.claimButton}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
