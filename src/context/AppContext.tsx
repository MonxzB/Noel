import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { content } from '../content'
import { createMusicBox, type MusicBox } from '../lib/musicBox'
import { detectTier, type Tier } from '../lib/device'
import { load, save } from '../lib/storage'
import { createYouTubeAudio, type YouTubeAudioController } from '../lib/youtubeAudio'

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

  // ---------- music ----------
  const [musicOn, setMusicOn] = useState(false)
  const ytRef = useRef<YouTubeAudioController | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const boxRef = useRef<MusicBox | null>(null)
  const modeRef = useRef<'none' | 'youtube' | 'file' | 'box'>('none')
  const wantRef = useRef(false)

  const playBox = useCallback(() => {
    const ctx = ctxRef.current
    if (!ctx || !content.music.fallbackMusicBox) {
      modeRef.current = 'none'
      setMusicOn(false)
      return
    }
    if (!boxRef.current) boxRef.current = createMusicBox(ctx, content.music.volume * 0.9)
    ctx.resume().catch(() => {})
    boxRef.current.start()
    modeRef.current = 'box'
    setMusicOn(true)
  }, [])

  const playLocalOrBox = useCallback(() => {
    const a = audioRef.current
    if (!a || a.error) return playBox()
    const p = a.play()
    if (p && typeof p.then === 'function') {
      p.then(() => {
        modeRef.current = 'file'
        setMusicOn(true)
      }).catch(() => playBox())
    } else {
      modeRef.current = 'file'
      setMusicOn(true)
    }
  }, [playBox])

  useEffect(() => {
    // Pre-create local <audio> element as fallback
    const a = new Audio()
    a.loop = true
    a.preload = 'auto'
    a.volume = content.music.volume
    a.src = content.music.src
    a.addEventListener('error', () => {
      /* missing file -> fallback handled in playLocalOrBox */
    })
    audioRef.current = a

    // Pre-initialize official YouTube IFrame Player if youtubeId is configured
    const ytId = content.music.youtubeId?.trim()
    if (ytId) {
      ytRef.current = createYouTubeAudio(ytId, content.music.volume, {
        onPlaying: () => {
          boxRef.current?.stop()
          audioRef.current?.pause()
          modeRef.current = 'youtube'
          setMusicOn(true)
        },
        onError: () => {
          if (wantRef.current && modeRef.current !== 'file' && modeRef.current !== 'box') {
            playLocalOrBox()
          }
        },
      })
    }

    return () => {
      ytRef.current?.destroy()
      ytRef.current = null
      a.pause()
      a.src = ''
    }
  }, [playLocalOrBox])

  /** Must run inside a user gesture (click/tap). */
  const startMusic = useCallback(() => {
    wantRef.current = true
    // Unlock an AudioContext synchronously within the gesture for fallback synth if needed
    if (!ctxRef.current && content.music.fallbackMusicBox) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (AC) ctxRef.current = new AC()
      } catch {
        ctxRef.current = null
      }
    }
    ctxRef.current?.resume().catch(() => {})

    // Priority 1: YouTube IFrame Player (when configured and healthy)
    const yt = ytRef.current
    if (yt && !yt.hasFailed()) {
      modeRef.current = 'youtube'
      setMusicOn(true)
      yt.play()
      return
    }

    // Priority 2: Local MP3 -> Fallback MusicBox
    if (modeRef.current === 'box') return playBox()
    playLocalOrBox()
  }, [playBox, playLocalOrBox])

  const stopMusic = useCallback(() => {
    ytRef.current?.pause()
    audioRef.current?.pause()
    boxRef.current?.stop()
    setMusicOn(false)
  }, [])

  const toggleMusic = useCallback(() => {
    if (musicOn) {
      wantRef.current = false
      stopMusic()
    } else startMusic()
  }, [musicOn, startMusic, stopMusic])

  // pause when tab hidden, resume when visible
  useEffect(() => {
    const h = () => {
      if (document.hidden) {
        ytRef.current?.pause()
        audioRef.current?.pause()
        boxRef.current?.stop()
      } else if (wantRef.current) {
        if (modeRef.current === 'youtube') ytRef.current?.play()
        else if (modeRef.current === 'file') audioRef.current?.play().catch(() => {})
        else if (modeRef.current === 'box') boxRef.current?.start()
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
