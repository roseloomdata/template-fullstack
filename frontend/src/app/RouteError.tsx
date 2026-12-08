import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/EmptyState'
import { buttonVariants } from '@/components/ui/button'

/** A page that does not exist, or one that crashed while rendering. */
export function RouteError() {
  const { t } = useTranslation('common')
  const error = useRouteError()
  const missing = isRouteErrorResponse(error) && error.status === 404
  if (!missing) console.error(error)
  return (
    <EmptyState
      title={missing ? t('notFound.title') : t('error.title')}
      text={
        missing
          ? t('notFound.text')
          : error instanceof Error
            ? error.message
            : String(error)
      }
      action={
        <Link to="/" className={buttonVariants({ variant: 'outline' })}>
          {t('notFound.back')}
        </Link>
      }
    />
  )
}
