import enCommon from './locales/en/common'
import enItems from './locales/en/items'
import frCommon from './locales/fr/common'
import frItems from './locales/fr/items'

/** One namespace per feature area; French is the source of every key. */
export const resources = {
  fr: { common: frCommon, items: frItems },
  en: { common: enCommon, items: enItems },
} as const

export const NAMESPACES = ['common', 'items'] as const
