import { CheckCircleIcon, type Icon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** An empty page's message: what is missing, what to do, the action.
 *  No illustration: words are enough. */
export function EmptyState({
  title,
  text,
  action,
}: {
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-14 text-center">
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-lg font-semibold tracking-tight text-balance">
          {title}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      </div>
      {action}
    </div>
  )
}

/**
 * A list with nothing to show (GitHub's, Stripe's): an icon, what is
 * missing, a sentence on what to do, then the action. `done` is inbox zero:
 * a green check instead of the icon. Borders come from where it sits.
 */
export function EmptyMessage({
  icon: Glyph,
  done = false,
  title,
  children,
  action,
  className,
}: {
  icon?: Icon
  done?: boolean
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 px-6 py-12 text-center',
        className,
      )}
    >
      {done ? (
        // Done: the signal in its colour, bare (no tile behind it).
        <CheckCircleIcon weight="fill" className="mb-1 size-9 text-success" />
      ) : (
        Glyph && <Glyph className="mb-1 size-9 text-muted-foreground" />
      )}
      <p className="font-medium text-balance">{title}</p>
      {children && (
        <p className="max-w-md text-sm text-pretty text-muted-foreground">
          {children}
        </p>
      )}
      {action && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>
      )}
    </div>
  )
}
