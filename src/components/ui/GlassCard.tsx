import type { HTMLAttributes, ReactNode } from 'react'

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** Visual density: 'light' = --glass, 'dark' = --glass-dark (>=46% navy), 'navy' = --navy-modal (85% navy) */
  tone?: 'light' | 'dark' | 'navy'
  /** Optional subtle wavy scalloped bottom/edge accent via SVG clip/overlay for large cards */
  wavy?: boolean
}

/**
 * Shared Winter Night Blue GlassCard:
 * - Background from --glass / --glass-dark / --navy-modal
 * - 14px backdrop-blur, 1.5px --glass-border, 28px radius, --shadow
 */
export default function GlassCard({
  children,
  tone = 'light',
  wavy = false,
  className = '',
  style,
  ...rest
}: GlassCardProps) {
  const toneClass =
    tone === 'navy' ? 'glass-navy' : tone === 'dark' ? 'glass-dark rounded-glass' : 'glass-card'

  return (
    <div
      className={`relative overflow-hidden ${toneClass} ${className}`}
      style={style}
      {...rest}
    >
      {wavy && (
        <svg
          viewBox="0 0 400 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-4 w-full opacity-25"
        >
          <path
            d="M0 0 H400 V10 Q375 20 350 10 T300 10 T250 10 T200 10 T150 10 T100 10 T50 10 T0 10 Z"
            fill="var(--snow)"
          />
        </svg>
      )}
      {children}
    </div>
  )
}
