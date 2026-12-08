import enCategories from './locales/en/categories'
import enCommon from './locales/en/common'
import enItems from './locales/en/items'
import frCategories from './locales/fr/categories'
import frCommon from './locales/fr/common'
import frItems from './locales/fr/items'

/** One namespace per feature area; French is the source of every key. */
export const resources = {
  fr: { common: frCommon, items: frItems, categories: frCategories },
  en: { common: enCommon, items: enItems, categories: enCategories },
} as const

export const NAMESPACES = ['common', 'items', 'categories'] as const
