import type { CalcMode, CalcStep } from '../content'

export type CalcKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '.'
  | '+'
  | '−'
  | '×'
  | '÷'
  | '='
  | '%'
  | '±'
  | 'AC'

export type CalcOp = '+' | '−' | '×' | '÷'

export interface CalcState {
  display: string
  expression: string
  accumulator: number | null
  pendingOp: CalcOp | null
  waitingForNew: boolean
  justEvaluated: boolean
  isError: boolean
}

export function createInitialCalcState(): CalcState {
  return {
    display: '0',
    expression: '',
    accumulator: null,
    pendingOp: null,
    waitingForNew: true,
    justEvaluated: false,
    isError: false,
  }
}

/** Round away floating-point artifacts (e.g. 0.1 + 0.2 -> 0.3). */
function roundNice(n: number): number {
  if (!Number.isFinite(n)) return n
  const rounded = Number(n.toPrecision(12))
  return Object.is(rounded, -0) ? 0 : rounded
}

function applyOp(a: number, op: CalcOp, b: number): number | null {
  switch (op) {
    case '+':
      return roundNice(a + b)
    case '−':
      return roundNice(a - b)
    case '×':
      return roundNice(a * b)
    case '÷':
      if (b === 0) return null
      return roundNice(a / b)
  }
}

function parseRawNumber(raw: string): number {
  const normalized = raw.replace(/−/g, '-')
  const val = Number(normalized)
  return Number.isFinite(val) ? val : 0
}

function numberToRaw(n: number): string {
  const r = roundNice(n)
  if (!Number.isFinite(r)) return 'Error'
  return String(r).replace(/-/g, '−')
}

/** Format raw calculator string into Vietnamese display style (e.g. "8760" -> "8.760", "12.5" -> "12,5"). */
export function formatViDisplay(raw: string): string {
  if (!raw || raw === 'Error') return raw || '0'
  const isNeg = raw.startsWith('−') || raw.startsWith('-')
  const unsigned = isNeg ? raw.slice(1) : raw
  const [intPartRaw, fracPart] = unsigned.split('.')
  const intDigits = intPartRaw.replace(/\D/g, '') || '0'
  const intGrouped = intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const sign = isNeg && (intDigits !== '0' || (fracPart && /[1-9]/.test(fracPart))) ? '−' : ''
  if (fracPart !== undefined) {
    return `${sign}${intGrouped},${fracPart}`
  }
  return `${sign}${intGrouped}`
}

/** Parse a script string like "365×24=" or "−8759=" into canonical CalcKey tokens. */
export function parseCalcKeys(keys: string): CalcKey[] {
  const out: CalcKey[] = []
  const chars = Array.from(keys)
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (ch === ' ') continue
    if (ch === 'A' && chars[i + 1] === 'C') {
      out.push('AC')
      i++
      continue
    }
    if (ch === 'C' || ch === 'c') {
      out.push('AC')
      continue
    }
    if (ch === '+' && chars[i + 1] === '/' && (chars[i + 2] === '−' || chars[i + 2] === '-')) {
      out.push('±')
      i += 2
      continue
    }
    if (ch >= '0' && ch <= '9') {
      out.push(ch as CalcKey)
      continue
    }
    if (ch === '.' || ch === ',') {
      out.push('.')
      continue
    }
    if (ch === '+') {
      out.push('+')
      continue
    }
    if (ch === '−' || ch === '-' || ch === '–') {
      out.push('−')
      continue
    }
    if (ch === '×' || ch === '*' || ch === 'x' || ch === 'X') {
      out.push('×')
      continue
    }
    if (ch === '÷' || ch === '/') {
      out.push('÷')
      continue
    }
    if (ch === '=') {
      out.push('=')
      continue
    }
    if (ch === '%') {
      out.push('%')
      continue
    }
    if (ch === '±') {
      out.push('±')
    }
  }
  return out
}

/** Pure state transition — zero eval(). */
export function stepCalc(prev: CalcState, key: CalcKey): CalcState {
  if (key === 'AC') return createInitialCalcState()

  if (prev.isError) {
    if (key >= '0' && key <= '9') {
      return {
        ...createInitialCalcState(),
        display: key,
        waitingForNew: false,
      }
    }
    return prev
  }

  // Digit input
  if (key >= '0' && key <= '9') {
    if (prev.justEvaluated) {
      return {
        ...createInitialCalcState(),
        display: key,
        waitingForNew: false,
      }
    }
    if (prev.waitingForNew || prev.display === '0') {
      return {
        ...prev,
        display: key,
        waitingForNew: false,
      }
    }
    if (prev.display.replace(/\D/g, '').length >= 12) return prev
    return {
      ...prev,
      display: prev.display + key,
    }
  }

  // Decimal point
  if (key === '.') {
    if (prev.justEvaluated) {
      return {
        ...createInitialCalcState(),
        display: '0.',
        waitingForNew: false,
      }
    }
    if (prev.waitingForNew) {
      return {
        ...prev,
        display: '0.',
        waitingForNew: false,
      }
    }
    if (prev.display.includes('.')) return prev
    return {
      ...prev,
      display: prev.display + '.',
    }
  }

  // Toggle sign
  if (key === '±') {
    if (prev.display === '0') return prev
    const next = prev.display.startsWith('−') ? prev.display.slice(1) : `−${prev.display}`
    return { ...prev, display: next }
  }

  // Percent
  if (key === '%') {
    const val = parseRawNumber(prev.display)
    const next = numberToRaw(val / 100)
    return { ...prev, display: next, waitingForNew: true }
  }

  // Binary operator
  if (key === '+' || key === '−' || key === '×' || key === '÷') {
    const currentVal = parseRawNumber(prev.display)

    // Allow changing operator before entering the next operand
    if (prev.pendingOp && prev.waitingForNew && !prev.justEvaluated) {
      const base = prev.accumulator ?? currentVal
      return {
        ...prev,
        pendingOp: key,
        expression: `${formatViDisplay(numberToRaw(base))} ${key}`,
      }
    }

    if (prev.accumulator !== null && prev.pendingOp && !prev.waitingForNew) {
      const res = applyOp(prev.accumulator, prev.pendingOp, currentVal)
      if (res === null) {
        return {
          display: 'Error',
          expression: `${formatViDisplay(numberToRaw(prev.accumulator))} ${prev.pendingOp} ${formatViDisplay(prev.display)} =`,
          accumulator: null,
          pendingOp: null,
          waitingForNew: true,
          justEvaluated: true,
          isError: true,
        }
      }
      const resRaw = numberToRaw(res)
      return {
        display: resRaw,
        expression: `${formatViDisplay(resRaw)} ${key}`,
        accumulator: res,
        pendingOp: key,
        waitingForNew: true,
        justEvaluated: false,
        isError: false,
      }
    }

    const baseRaw = numberToRaw(currentVal)
    return {
      ...prev,
      accumulator: currentVal,
      pendingOp: key,
      expression: `${formatViDisplay(baseRaw)} ${key}`,
      waitingForNew: true,
      justEvaluated: false,
    }
  }

  // Equals
  if (key === '=') {
    if (prev.accumulator === null || prev.pendingOp === null) {
      return {
        ...prev,
        waitingForNew: true,
        justEvaluated: true,
      }
    }
    const right = parseRawNumber(prev.display)
    const leftRaw = numberToRaw(prev.accumulator)
    const rightRaw = numberToRaw(right)
    const expr = `${formatViDisplay(leftRaw)} ${prev.pendingOp} ${formatViDisplay(rightRaw)} =`
    const res = applyOp(prev.accumulator, prev.pendingOp, right)
    if (res === null) {
      return {
        display: 'Error',
        expression: expr,
        accumulator: null,
        pendingOp: null,
        waitingForNew: true,
        justEvaluated: true,
        isError: true,
      }
    }
    return {
      display: numberToRaw(res),
      expression: expr,
      accumulator: res,
      pendingOp: null,
      waitingForNew: true,
      justEvaluated: true,
      isError: false,
    }
  }

  return prev
}

export interface CalcConfig {
  mode: CalcMode
  calcScript: CalcStep[]
  countdownScript: CalcStep[]
  glitchScript: CalcStep[]
}

/** Resolve active script tokens ({{today}}, {{daysToChristmas}}) and fallback rules. */
export function resolveCalcScript(cfg: CalcConfig, now = new Date()): CalcStep[] {
  const month = now.getMonth() + 1
  const day = now.getDate()
  const daysToChristmas = 25 - day

  const replaceTokens = (s: string) =>
    s
      .replace(/\{\{today\}\}/g, String(day))
      .replace(/\{\{daysToChristmas\}\}/g, String(Math.max(0, daysToChristmas)))

  if (cfg.mode === 'glitch') {
    return cfg.glitchScript.map((st) => ({
      ...st,
      keys: replaceTokens(st.keys),
      caption: st.caption ? replaceTokens(st.caption) : undefined,
    }))
  }

  if (cfg.mode === 'countdown') {
    if (month === 12 && day >= 1 && day <= 25) {
      if (day === 25) {
        return [{ keys: '25−25=', caption: 'Hôm nay là Giáng sinh!', holdMs: 2000 }]
      }
      return cfg.countdownScript.map((st) => ({
        ...st,
        keys: replaceTokens(st.keys),
        caption: st.caption ? replaceTokens(st.caption) : undefined,
      }))
    }
    // Outside Dec 1–25 -> fall back automatically to default script
  }

  return cfg.calcScript.map((st) => ({
    ...st,
    keys: replaceTokens(st.keys),
    caption: st.caption ? replaceTokens(st.caption) : undefined,
  }))
}

/** Compute the final state of a script instantaneously (used for prefers-reduced-motion). */
export function evaluateScriptFinal(steps: CalcStep[]): { state: CalcState; caption?: string } {
  let st = createInitialCalcState()
  let lastCaption: string | undefined
  for (const step of steps) {
    const keys = parseCalcKeys(step.keys)
    for (const k of keys) {
      st = stepCalc(st, k)
    }
    if (step.caption) lastCaption = step.caption
  }
  return { state: st, caption: lastCaption }
}
