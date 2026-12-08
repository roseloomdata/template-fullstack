import { defineConfig, mergeConfig } from 'vitest/config'

import viteConfig from './vite.config.ts'

/** Unit tests (src/**\/*.test.ts): `npm test`. */
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['src/**/*.test.{ts,tsx}'],
      // The i18n module reads the browser's language and storage on import.
      environment: 'jsdom',
    },
  }),
)
