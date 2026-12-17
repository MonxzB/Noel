import { motion } from 'framer-motion'
import { useMemo } from 'react'

function graphemes(s: string) {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter
  if (Seg) return Array.from(new Seg('vi', { granularity: 'grapheme' }).segment(s), (x) => x.segment)
  return Array.from(s)
}

interface Props {
  text: string
  className?: string
  charClassName?: string
  delay?: number
  stagger?: number
  play?: boolean
}

/** Split-text reveal, letter by letter, words kept together for wrapping. */
export default function SplitText({ text, className = '', charClassName = '', delay = 0, stagger = 0.045, play = true }: Props) {
  const words = useMemo(() => text.split(' ').map((w) => graphemes(w)), [text])
  let idx = 0
  return (
    <span className={className} aria-label={text} role="text">
      {words.map((chars, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap" aria-hidden="true">
          {chars.map((c, ci) => {
            const i = idx++
            return (
              <motion.span
                key={ci}
                className={`inline-block ${charClassName}`}
                initial={{ opacity: 0, y: '0.5em', rotateX: -70, filter: 'blur(8px)' }}
                animate={play ? { opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' } : undefined}
                transition={{ delay: delay + i * stagger, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {c}
              </motion.span>
            )
          })}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  )
}
