import { useEffect, useSyncExternalStore } from 'react'

/** Light, dark, or as the device is set. */
export type Theme = 'light' | 'dark' | 'auto'
export const THEMES: readonly Theme[] = ['light', 'dark', 'auto']

const KEY = 'app.theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
const listeners = new Set<() => void>()

function read(): Theme {
  try {
    const value = localStorage.getItem(KEY)
    return THEMES.includes(value as Theme) ? (value as Theme) : 'auto'
  } catch {
    return 'auto'
  }
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Blocked storage: the choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The chosen theme (kept in this browser), as React state. */
export const useTheme = () => useSyncExternalStore(subscribe, read)

/** Whether the page is dark now (the `dark` class on <html>). */
export const isDark = (theme: Theme) =>
  theme === 'dark' ||
  (theme === 'auto' && window.matchMedia(DARK_QUERY).matches)

/**
 * Puts the theme on the page: the `dark` class on <html> (the tokens in
 * styles/tokens.css follow it), and in auto mode follows the device as it
 * changes. index.html applies the stored choice before the first paint.
 */
export function ThemeSync() {
  const theme = useTheme()
  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY)
    const apply = () => {
      const dark = isDark(theme)
      document.documentElement.classList.toggle('dark', dark)
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#121216' : '#f7f7f9')
    }
    apply()
    if (theme !== 'auto') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  return null
}
