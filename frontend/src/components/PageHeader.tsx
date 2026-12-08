import type { ReactNode } from 'react'

/** Page title, one-line description and the page's main actions on the
 *  right. Every page starts with it. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  // Phones: the title and its action share the first line, the description
  // takes the full width below. From the tablet on, the actions sit to the
  // right of both.
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1">
      <h1 className="col-start-1 row-start-1 flex min-h-11 items-center font-display text-3xl leading-tight font-medium tracking-tight text-balance md:min-h-0">
        {title}
      </h1>
      {description && (
        <p className="col-span-2 col-start-1 row-start-2 max-w-prose text-sm text-pretty text-muted-foreground sm:col-span-1">
          {description}
        </p>
      )}
      {actions && (
        <div className="col-start-2 row-start-1 flex flex-wrap items-center justify-end gap-2 sm:row-end-3">
          {actions}
        </div>
      )}
    </header>
  )
}
