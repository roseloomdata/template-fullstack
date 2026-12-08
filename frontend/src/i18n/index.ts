import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'

import { NAMESPACES, resources } from './resources'
import { LOCALES, type Locale } from './types'

export { LOCALES, type Locale } from './types'

const KEY = 'app.locale'

function stored(): Locale | null {
  try {
    const value = localStorage.getItem(KEY)
    return LOCALES.includes(value as Locale) ? (value as Locale) : null
  } catch {
    return null
  }
}

/** The last choice on this browser, else the browser's language (English
 *  unless it asks for French). index.html decides the same before the first
 *  paint. */
function initialLocale(): Locale {
  return (
    stored() ??
    (navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en')
  )
}

/** The app's own instance; react-i18next's hooks use it. */
const i18n = createInstance()
void i18n.use(initReactI18next).init({
  resources,
  ns: NAMESPACES,
  defaultNS: 'common',
  lng: initialLocale(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
})
document.documentElement.lang = i18n.language

/** Switch the interface language: the page, `<html lang>` and this
 *  browser's memory of the choice. */
export function setLocale(locale: Locale) {
  if (i18n.language !== locale) void i18n.changeLanguage(locale)
  document.documentElement.lang = locale
  try {
    localStorage.setItem(KEY, locale)
  } catch {
    // Blocked storage: the choice lasts until the page is reloaded.
  }
}

export const currentLocale = (): Locale =>
  i18n.language === 'en' ? 'en' : 'fr'

export default i18n
