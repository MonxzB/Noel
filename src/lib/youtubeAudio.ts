/**
 * Lightweight wrapper around the official YouTube IFrame Player API
 * for background music playback with automatic looping & clean fallback.
 */

interface YTPlayer {
  playVideo: () => void
  pauseVideo: () => void
  stopVideo: () => void
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  setVolume: (volume: number) => void
  unMute: () => void
  destroy: () => void
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      width?: number
      height?: number
      videoId: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: () => void
        onStateChange?: (e: { data: number }) => void
        onError?: (e: { data: number }) => void
      }
    }
  ) => YTPlayer
  PlayerState: {
    ENDED: number
    PLAYING: number
    PAUSED: number
  }
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

/** Accepts either a bare 11-char video ID or a full YouTube / YouTube Music URL. */
export function extractYouTubeId(input: string): string {
  const raw = input.trim()
  if (!raw) return ''
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw
  try {
    const u = new URL(raw)
    const v = u.searchParams.get('v')
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v
    const seg = u.pathname.split('/').filter(Boolean).pop() ?? ''
    if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg
  } catch {
    // ignore invalid URL
  }
  return ''
}

let apiPromise: Promise<YTNamespace> | null = null

function loadYouTubeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady
    const timeout = window.setTimeout(() => {
      reject(new Error('YouTube IFrame API load timeout'))
    }, 8000)

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout)
      prevReady?.()
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error('YT.Player unavailable'))
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    )
    if (!existing) {
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      s.onerror = () => {
        window.clearTimeout(timeout)
        reject(new Error('Failed to load YouTube IFrame API'))
      }
      document.head.appendChild(s)
    }
  })

  return apiPromise
}

export interface YouTubeAudioController {
  play: () => void
  pause: () => void
  isReady: () => boolean
  hasFailed: () => boolean
  destroy: () => void
}

export function createYouTubeAudio(
  videoIdOrUrl: string,
  volume01: number,
  callbacks: {
    onPlaying?: () => void
    onError?: (code?: number) => void
  }
): YouTubeAudioController | null {
  const videoId = extractYouTubeId(videoIdOrUrl)
  if (!videoId || typeof document === 'undefined') return null

  let player: YTPlayer | null = null
  let ready = false
  let failed = false
  let destroyed = false
  let pendingPlay = false
  let startWatchdog: number | null = null

  // Hidden off-screen host (kept rendered — not display:none — so browsers allow audio playback)
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText =
    'position:fixed;left:-9999px;top:-9999px;width:200px;height:200px;opacity:0;pointer-events:none;overflow:hidden;'
  const target = document.createElement('div')
  host.appendChild(target)
  document.body.appendChild(host)

  const clearWatchdog = () => {
    if (startWatchdog !== null) {
      window.clearTimeout(startWatchdog)
      startWatchdog = null
    }
  }

  const triggerFail = (code?: number) => {
    if (failed || destroyed) return
    failed = true
    pendingPlay = false
    clearWatchdog()
    callbacks.onError?.(code)
  }

  loadYouTubeApi()
    .then((YT) => {
      if (destroyed) return
      player = new YT.Player(target, {
        width: 200,
        height: 200,
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: 1,
          modestbranding: 1,
          playsinline: 1,
          playlist: videoId,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (destroyed || !player) return
            ready = true
            try {
              player.setVolume(Math.max(0, Math.min(100, Math.round(volume01 * 100))))
            } catch {
              // ignore
            }
            if (pendingPlay) {
              pendingPlay = false
              try {
                player.unMute()
                player.playVideo()
              } catch {
                triggerFail()
              }
            }
          },
          onStateChange: (e) => {
            if (destroyed || !player) return
            if (e.data === 1) {
              // PLAYING
              clearWatchdog()
              callbacks.onPlaying?.()
            } else if (e.data === 3 && startWatchdog !== null) {
              // BUFFERING -> extend timeout so slower connections finish buffering
              clearWatchdog()
              startWatchdog = window.setTimeout(() => {
                if (!destroyed && !failed) triggerFail(-1)
              }, 6000)
            } else if (e.data === 0) {
              // ENDED -> seamless loop backup
              try {
                player.seekTo(0, true)
                player.playVideo()
              } catch {
                // ignore
              }
            }
          },
          onError: (e) => {
            // 101 / 150 = embed disabled by owner; 100 = not found; 2/5 = playback error
            triggerFail(e.data)
          },
        },
      })
    })
    .catch(() => {
      triggerFail()
    })

  return {
    play: () => {
      if (destroyed || failed) return
      clearWatchdog()
      // If YouTube doesn't start playing within 4.5s (blocked network / embed restriction), fall back cleanly
      startWatchdog = window.setTimeout(() => {
        if (!destroyed && !failed) {
          triggerFail(-1)
        }
      }, 4500)

      if (ready && player) {
        try {
          player.setVolume(Math.max(0, Math.min(100, Math.round(volume01 * 100))))
          player.unMute()
          player.playVideo()
        } catch {
          triggerFail()
        }
      } else {
        pendingPlay = true
      }
    },
    pause: () => {
      pendingPlay = false
      clearWatchdog()
      if (ready && player) {
        try {
          player.pauseVideo()
        } catch {
          // ignore
        }
      }
    },
    isReady: () => ready,
    hasFailed: () => failed,
    destroy: () => {
      destroyed = true
      clearWatchdog()
      try {
        player?.destroy()
      } catch {
        // ignore
      }
      player = null
      host.remove()
    },
  }
}
