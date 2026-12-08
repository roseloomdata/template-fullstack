import type fr from '../fr/common'
import type { Translation } from '../../types'

const common = {
  appName: 'App',
  actions: { close: 'Close' },
  languageSwitch: { show: 'Show in English' },
  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
    auto: 'Automatic',
  },
  notFound: {
    title: 'Page not found',
    text: 'This page does not exist or no longer exists.',
    back: 'Back to home',
  },
  error: {
    title: 'This page could not be loaded',
    retry: 'Try again',
  },
} satisfies Translation<typeof fr>

export default common
