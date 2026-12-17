import { motion } from 'framer-motion'
import { useState } from 'react'
import { content, type Memory } from '../../content'

function MemoryPhoto({ memory, index }: { memory: Memory; index: number }) {
  const [broken, setBroken] = useState(!memory.image)
  const gradients = [
    'from-[#ff4d6d]/35 via-[#7c3aed]/30 to-[#06b6d4]/25',
    'from-[#ffd166]/35 via-[#ff4d6d]/25 to-[#ec4899]/25',
    'from-[#2dd4a7]/35 via-[#06b6d4]/25 to-[#7c3aed]/25',
    'from-[#a78bfa]/35 via-[#ff8fab]/25 to-[#ffd166]/25',
  ]

  if (broken || !memory.image) {
    return (
      <div
        className={`flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br ${gradients[index % gradients.length]} sm:h-32 sm:w-32`}
        aria-hidden="true"
      >
        <span className="text-3xl">{memory.emoji ?? '✨'}</span>
        <span className="mt-1 font-display text-[10px] text-white/60">
          Kỷ niệm #{String(index + 1).padStart(2, '0')}
        </span>
      </div>
    )
  }

  return (
    <img
      src={memory.image}
      alt={memory.title}
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-28 w-28 shrink-0 rounded-2xl border border-white/15 object-cover sm:h-32 sm:w-32"
    />
  )
}

export default function Timeline() {
  return (
    <section id="timeline" className="section">
      <motion.div
        className="mx-auto max-w-xl text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <div className="chip mb-3">
          <span className="h-2 w-2 rounded-full bg-emerald shadow-[0_0_8px_#2dd4a7]" />
          <span>{content.timeline.badge}</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {content.timeline.title}
        </h2>
        <p className="mt-2 text-sm text-white/70 sm:text-base">{content.timeline.subtitle}</p>
      </motion.div>

      {/* Vertical timeline list */}
      <div className="relative mx-auto mt-12 max-w-2xl">
        {/* Vertical glowing line */}
        <div
          className="pointer-events-none absolute bottom-4 left-5 top-4 w-px sm:left-6"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,77,109,0.7), rgba(255,209,102,0.5) 50%, rgba(45,212,167,0.7))',
          }}
          aria-hidden="true"
        />

        <ol className="space-y-6">
          {content.memories.map((m, i) => {
            const isLast = i === content.memories.length - 1
            return (
              <motion.li
                key={i}
                className="relative pl-12 sm:pl-16"
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, delay: Math.min(i * 0.08, 0.24) }}
              >
                {/* Node dot */}
                <span
                  className={`absolute left-[13px] top-7 h-3.5 w-3.5 rounded-full border-2 border-[#050816] sm:left-[17px] ${
                    isLast
                      ? 'bg-gold shadow-[0_0_14px_#ffd166]'
                      : 'bg-emerald shadow-[0_0_12px_#2dd4a7]'
                  }`}
                  aria-hidden="true"
                />

                <article className="glass p-5 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <MemoryPhoto memory={m} index={i} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-gold/85">{m.date}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-display text-[11px] font-medium ${
                            isLast
                              ? 'bg-gold/15 text-gold'
                              : 'bg-emerald/15 text-emerald'
                          }`}
                        >
                          {isLast ? 'Đang chờ…' : 'Đã lưu giữ'}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-white sm:text-xl">{m.title}</h3>
                      {m.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                          {m.description}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
