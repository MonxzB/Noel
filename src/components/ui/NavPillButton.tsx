import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface NavPillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
}

/**
 * Shared primary navigation pill button:
 * - Pill (999px), --teal background, bold white text, --shadow-teal
 * - Hover lifts 2px (--teal-hover), white focus ring
 */
export default function NavPillButton({
  children,
  className = '',
  type = 'button',
  ...rest
}: NavPillButtonProps) {
  return (
    <button type={type} className={`btn-teal ${className}`} {...rest}>
      {children}
    </button>
  )
}
