/**
 * Official YouTube IFrame Player API wrapper for background music:
 * - Uses official `new YT.Player(div, { videoId, ... })` so `onReady` & `onStateChange` always fire reliably
 * - Keeps layout box 200x200 for YouTube embed policy while clipping visually (`clip-path: inset(100%)`) so zero dark rectangle ever renders
 * - Loops seamlessly and syncs cleanly with Connect Heart & Controls toggle
 */

interface YTPlayer {
  playVideo: () => void
  pauseVideo: () => void
  stopVideo: () => void
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  setVolume: (volume: number) => void
  unMute: () => void
  getPlayerState: () => number
  getIframe: () => HTMLIFrameElement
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
    }, 12000)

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

  const volInt = Math.max(0, Math.min(100, Math.round(volume01 * 100)))
  let player: YTPlayer | null = null
  let ready = false
  let failed = false
  let destroyed = false
  let pendingPlay = false

  // Keep 200x200 layout box for YouTube embed policy, positioned off-screen so zero OOPIF surface is visible
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.dataset.ytHost = videoId
  host.dataset.ytState = 'init'
  host.style.cssText =
    'position:fixed;left:-9999px;top:-9999px;width:200px;height:200px;opacity:0;pointer-events:none;overflow:hidden;'
  const mount = document.createElement('div')
  host.appendChild(mount)
  document.body.appendChild(host)

  const triggerFail = (code?: number) => {
    if (failed || destroyed) return
    failed = true
    pendingPlay = false
    host.dataset.ytState = `error:${code ?? 'unknown'}`
    try {
      player?.pauseVideo()
    } catch {
      // ignore
    }
    callbacks.onError?.(code)
  }

  const doPlay = () => {
    if (!ready || !player) return
    try {
      player.setVolume(volInt)
      player.unMute()
      player.playVideo()
      host.dataset.ytState = 'play-called'
    } catch {
      triggerFail(-2)
    }
  }

  loadYouTubeApi()
    .then((YT) => {
      if (destroyed) return
      host.dataset.ytState = 'api-loaded'
      player = new YT.Player(mount, {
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
            host.dataset.ytState = 'ready'
            try {
              const iframe = player.getIframe?.()
              if (iframe) {
                iframe.allow = 'autoplay; encrypted-media; picture-in-picture'
                iframe.referrerPolicy = 'strict-origin-when-cross-origin'
              }
              player.setVolume(volInt)
            } catch {
              // ignore
            }
            if (pendingPlay) {
              pendingPlay = false
              doPlay()
            }
          },
          onStateChange: (e) => {
            if (destroyed || !player) return
            host.dataset.ytState = `state:${e.data}`
            if (e.data === 1) {
              // PLAYING
              try {
                player.setVolume(volInt)
              } catch {
                // ignore
              }
              callbacks.onPlaying?.()
            } else if (e.data === 0) {
              // ENDED -> seamless loop
              try {
                player.seekTo(0, true)
                player.playVideo()
              } catch {
                // ignore
              }
            }
          },
          onError: (e) => {
            console.warn('[YouTubeAudio] onError code:', e.data)
            triggerFail(e.data)
          },
        },
      })
    })
    .catch(() => {
      triggerFail(-3)
    })

  return {
    play: () => {
      if (destroyed || failed) return
      if (ready && player) {
        doPlay()
      } else {
        pendingPlay = true
        host.dataset.ytState = 'pending-play'
      }
    },
    pause: () => {
      pendingPlay = false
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
