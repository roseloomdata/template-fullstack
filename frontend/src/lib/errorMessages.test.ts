import { describe, expect, it } from 'vitest'

import { apiErrorMessage, statusMessage } from './errorMessages'

describe('errorMessages', () => {
  it('fills a code’s sentence with its params', () => {
    expect(apiErrorMessage('string_too_short', { min_length: 1 }, 'en')).toBe(
      'This field is too short (at least 1 character(s)).',
    )
  })

  it('knows nothing of an unknown code', () => {
    expect(apiErrorMessage('no_such_code', {}, 'fr')).toBeUndefined()
  })

  it('falls back on the status', () => {
    expect(statusMessage(404, 'en')).toBe(
      'This page does not exist or no longer exists.',
    )
    expect(statusMessage(502, 'fr')).toMatch(/erreur inattendue/)
  })
})
