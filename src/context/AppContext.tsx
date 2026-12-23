import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { content } from '../content'
import { detectTier, type Tier } from '../lib/device'
import { load, save } from '../lib/storage'

interface AppState {
  entered: boolean
  enter: () => void
  reduceMotion: boolean
  toggleReduceMotion: () => void
  musicOn: boolean
  toggleMusic: () => void
  startMusic: () => void
  snowBoost: number
  setSnowBoost: (n: number) => void
  tier: Tier
  setTier: (t: Tier) => void
}

const Ctx = createContext<AppState | null>(null)

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside provider')
  return v
}

function useSystemReducedMotion() {
  const [v, setV] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const h = () => setV(mq.matches)
    mq.addEventListener?.('change', h)
    return () => mq.removeEventListener?.('change', h)
  }, [])
  return v
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false)
  const system = useSystemReducedMotion()
  const [override, setOverride] = useState<boolean | null>(() => load<boolean | null>('reduceMotion', null))
  const reduceMotion = override ?? system
  const [snowBoost, setSnowBoost] = useState(1)
  const [tier, setTier] = useState<Tier>(() => detectTier())

  // ---------- music (local MP3 via HTML5 Audio) ----------
  const [musicOn, setMusicOn] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const wantRef = useRef(false)

  const playLocalFile = useCallback(() => {
    const a = audioRef.current
    if (!a || a.error) {
      setMusicOn(false)
      return
    }
    const p = a.play()
    if (p && typeof p.then === 'function') {
      p.then(() => {
        setMusicOn(true)
      }).catch(() => {
        setMusicOn(false)
      })
    } else {
      setMusicOn(true)
    }
  }, [])

  useEffect(() => {
    const a = new Audio()
    a.loop = true
    a.preload = 'auto'
    a.volume = content.music.volume
    a.src = content.music.src
    a.addEventListener('error', () => {
      setMusicOn(false)
    })
    audioRef.current = a

    return () => {
      a.pause()
      a.src = ''
      audioRef.current = null
    }
  }, [])

  /** Must run inside a user gesture (click/tap). */
  const startMusic = useCallback(() => {
    wantRef.current = true
    playLocalFile()
  }, [playLocalFile])

  const stopMusic = useCallback(() => {
    audioRef.current?.pause()
    setMusicOn(false)
  }, [])

  const toggleMusic = useCallback(() => {
    if (musicOn) {
      wantRef.current = false
      stopMusic()
    } else {
      startMusic()
    }
  }, [musicOn, startMusic, stopMusic])

  // Pause when tab hidden, resume when visible
  useEffect(() => {
    const h = () => {
      if (document.hidden) {
        audioRef.current?.pause()
      } else if (wantRef.current) {
        audioRef.current?.play().catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [])

  // ---------- reduce motion ----------
  const toggleReduceMotion = useCallback(() => {
    setOverride((prev) => {
      const next = !(prev ?? system)
      save('reduceMotion', next)
      return next
    })
  }, [system])

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion)
  }, [reduceMotion])

  const value = useMemo<AppState>(
    () => ({
      entered,
      enter: () => setEntered(true),
      reduceMotion,
      toggleReduceMotion,
      musicOn,
      toggleMusic,
      startMusic,
      snowBoost,
      setSnowBoost,
      tier,
      setTier,
    }),
    [entered, reduceMotion, toggleReduceMotion, musicOn, toggleMusic, startMusic, snowBoost, tier],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
