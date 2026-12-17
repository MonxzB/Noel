import { AnimatePresence, motion } from 'framer-motion'
import { useRef, useState } from 'react'
import { content } from '../../content'
import { useApp } from '../../context/AppContext'
import { emitAddStar, emitSparkles } from '../../lib/events'

interface FlyingWish {
  id: number
  text: string
  startX: number
  startY: number
  endX: number
  endY: number
}

export default function WishSky() {
  const { reduceMotion } = useApp()
  const [text, setText] = useState('')
  const [sentCount, setSentCount] = useState(0)
  const [flying, setFlying] = useState<FlyingWish[]>([])
  const formRef = useRef<HTMLFormElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = text.trim()
    if (!clean) return

    const rect = formRef.current?.getBoundingClientRect()
    const startX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    const startY = rect ? rect.top + 20 : window.innerHeight * 0.6
    const endX = window.innerWidth * (0.15 + Math.random() * 0.7)
    const endY = window.innerHeight * (0.1 + Math.random() * 0.3)

    const id = Date.now() + Math.random()
    setText('')
    setSentCount((c) => c + 1)

    emitSparkles({
      x: startX,
      y: startY,
      count: 24,
      power: 240,
      colors: ['#ffd166', '#ffe29a', '#ffffff'],
    })

    if (reduceMotion) {
      emitAddStar({ x: endX, y: endY })
      return
    }

    setFlying((prev) => [...prev, { id, text: clean, startX, startY, endX, endY }])
    window.setTimeout(() => {
      emitAddStar({ x: endX, y: endY })
      emitSparkles({ x: endX, y: endY, count: 22, power: 180, colors: ['#ffd166', '#ffffff'] })
      setFlying((prev) => prev.filter((w) => w.id !== id))
    }, 2200)
  }

  return (
    <section id="wish" className="section flex flex-col items-center text-center">
      <motion.div
        className="max-w-xl"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <div className="chip mb-3">
          <span className="text-gold">★</span>
          <span>{content.wish.badge}</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {content.wish.title}
        </h2>
        <p className="mt-2 text-sm text-white/70 sm:text-base">{content.wish.subtitle}</p>
      </motion.div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="glass mt-8 flex w-full max-w-lg flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-3"
      >
        <label htmlFor="christmas-wish-input" className="sr-only">
          Nhập điều ước Giáng sinh của bạn
        </label>
        <input
          id="christmas-wish-input"
          type="text"
          maxLength={140}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={content.wish.placeholder}
          className="min-h-[48px] flex-1 rounded-2xl bg-white/[0.04] px-4 py-3 text-base text-white placeholder:text-white/40 focus:bg-white/[0.08] focus:outline-none sm:rounded-full"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="btn-neon shrink-0 px-6 text-sm sm:text-base"
        >
          {content.wish.button}
        </button>
      </form>

      <div className="mt-4 min-h-[24px] text-xs text-gold/85 sm:text-sm" aria-live="polite">
        {sentCount > 0 && (
          <span>
            ✨ Đã gửi {sentCount} điều ước lên bầu trời đêm — hãy nhìn lên những ngôi sao vàng phía trên nhé!
          </span>
        )}
      </div>

      {/* Flying lantern / star wish animation overlay */}
      <div className="pointer-events-none fixed inset-0 z-[85] overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {flying.map((w) => (
            <motion.div
              key={w.id}
              className="fixed left-0 top-0 flex flex-col items-center"
              initial={{ x: w.startX, y: w.startY, opacity: 1, scale: 1 }}
              animate={{
                x: [w.startX, (w.startX + w.endX) / 2 + 24, w.endX],
                y: [w.startY, (w.startY + w.endY) / 2 - 40, w.endY],
                scale: [1, 0.72, 0.22],
                opacity: [1, 1, 0],
              }}
              transition={{ duration: 2.2, ease: [0.22, 0.8, 0.36, 1] }}
              style={{ marginLeft: '-110px', marginTop: '-28px', width: '220px' }}
            >
              {/* Warm glowing lantern orb */}
              <div
                className="flex h-12 w-10 items-center justify-center rounded-[50%_50%_40%_40%] shadow-[0_0_28px_8px_rgba(255,209,102,0.85)]"
                style={{
                  background: 'radial-gradient(circle at 50% 45%, #fffdf5, #ffd166 55%, #ff7a59 100%)',
                }}
              >
                <span className="text-sm">✦</span>
              </div>
              <span className="mt-1.5 max-w-[200px] truncate rounded-full bg-[#050816]/75 px-3 py-1 font-hand text-base text-gold shadow-[0_0_12px_rgba(255,209,102,0.4)]">
                {w.text}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  )
}
