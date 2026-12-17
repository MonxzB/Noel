const PREFIX = 'christmas-chain:'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* private mode etc. */
  }
}

/** `?reset` in the URL wipes saved progress (handy while editing). */
export function maybeReset() {
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has('reset')) {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(PREFIX))
        .forEach((k) => localStorage.removeItem(k))
      url.searchParams.delete('reset')
      window.history.replaceState(null, '', url.toString())
    }
  } catch {
    /* ignore */
  }
}
