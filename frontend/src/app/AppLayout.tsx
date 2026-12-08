import { Link, Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitch } from '@/components/LanguageSwitch'
import { ThemeMenu } from '@/components/ThemeMenu'

/** The shell around every page: one thin bar, then the page. */
export function AppLayout() {
  const { t } = useTranslation('common')
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 md:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <img src="/favicon.svg" alt="" className="size-6" />
          {t('appName')}
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitch />
          <ThemeMenu />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-16 md:px-6 md:pt-10">
        <Outlet />
      </main>
    </div>
  )
}
