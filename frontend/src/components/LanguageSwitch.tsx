import { GlobeSimpleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { setLocale, type Locale } from '@/i18n'
import { cn } from '@/lib/utils'

/**
 * One quiet button offering the other language. Its label is written in
 * that language, so whoever cannot read the page can read it.
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const { t, i18n } = useTranslation('common')
  const other: Locale = i18n.language === 'en' ? 'fr' : 'en'
  const label = t('languageSwitch.show', { lng: other })
  return (
    <button
      type="button"
      lang={other}
      title={label}
      onClick={() => setLocale(other)}
      className={cn(
        'flex h-11 min-w-11 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none md:h-8',
        className,
      )}
    >
      <GlobeSimpleIcon className="size-4" />
      {other.toUpperCase()}
      <span className="sr-only"> {label}</span>
    </button>
  )
}
