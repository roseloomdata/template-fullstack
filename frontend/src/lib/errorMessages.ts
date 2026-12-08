/**
 * The API's error codes in the user's language. The backend answers in
 * English with a stable `code` and its `params` (backend/app/core/errors.py);
 * the sentence shown is chosen here. A code missing from this catalogue falls
 * back to a sentence by HTTP status, never to the English `detail`.
 * Add every new backend code here.
 */

import { currentLocale, type Locale } from '@/i18n'

type Entry = Record<Locale, string>

export type Params = Record<string, unknown>

const fill = (text: string, params: Params = {}) =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in params ? String(params[key]) : whole,
  )

/** Failures with no answer from the server. */
const CONNECTION: Record<'offline' | 'network' | 'timeout', Entry> = {
  offline: {
    fr: 'Vous êtes hors ligne. Vérifiez votre connexion internet.',
    en: 'You are offline. Check your internet connection.',
  },
  network: {
    fr: 'Le serveur est injoignable. Vérifiez votre connexion et réessayez.',
    en: 'The server cannot be reached. Check your connection and try again.',
  },
  timeout: {
    fr: 'Le serveur met trop de temps à répondre. Réessayez dans un instant.',
    en: 'The server is taking too long to answer. Try again in a moment.',
  },
}

/** Codes the backend may answer, generic (errors.py) and per route. */
const CODES: Record<string, Entry> = {
  bad_request: {
    fr: 'La demande est incorrecte.',
    en: 'The request is invalid.',
  },
  not_authenticated: {
    fr: 'Votre session a expiré. Reconnectez-vous.',
    en: 'Your session has expired. Please sign in again.',
  },
  forbidden: {
    fr: 'Vous n’avez pas accès à cette page.',
    en: 'You do not have access to this page.',
  },
  origin_not_allowed: {
    fr: 'Requête refusée : origine non autorisée.',
    en: 'Request refused: origin not allowed.',
  },
  not_found: {
    fr: 'Cette page n’existe pas ou plus.',
    en: 'This page does not exist or no longer exists.',
  },
  conflict: {
    fr: 'Cette modification entre en conflit avec une autre. Rechargez la page et réessayez.',
    en: 'This change conflicts with another one. Reload the page and try again.',
  },
  invalid_input: {
    fr: 'Certaines informations sont invalides.',
    en: 'Some information is invalid.',
  },
  string_too_short: {
    fr: 'Ce champ est trop court (au moins {min_length} caractère(s)).',
    en: 'This field is too short (at least {min_length} character(s)).',
  },
  string_too_long: {
    fr: 'Ce champ est trop long ({max_length} caractères au plus).',
    en: 'This field is too long ({max_length} characters at most).',
  },
  too_many_requests: {
    fr: 'Trop de tentatives. Patientez un instant avant de réessayer.',
    en: 'Too many attempts. Wait a moment before trying again.',
  },
  service_unavailable: {
    fr: 'Le service est momentanément indisponible. Réessayez dans un instant.',
    en: 'The service is temporarily unavailable. Try again in a moment.',
  },
  internal_error: {
    fr: 'Une erreur inattendue est survenue. Réessayez ; si elle persiste, contactez le support.',
    en: 'An unexpected error occurred. Try again; if it persists, contact support.',
  },
  // app/core/pagination.py
  invalid_cursor: {
    fr: 'La liste a changé. Rechargez la page.',
    en: 'The list has changed. Reload the page.',
  },
  // app/routes/items.py
  item_not_found: {
    fr: 'Cet élément n’existe pas ou plus.',
    en: 'This item does not exist or no longer exists.',
  },
  // app/routes/categories.py
  category_not_found: {
    fr: 'Cette catégorie n’existe pas ou plus.',
    en: 'This category does not exist or no longer exists.',
  },
  category_exists: {
    fr: 'La catégorie « {name} » existe déjà.',
    en: 'The category “{name}” already exists.',
  },
}

/** The sentence for an API code, or undefined when the code is unknown. */
export function apiErrorMessage(
  code: string | undefined,
  params?: Params,
  locale: Locale = currentLocale(),
): string | undefined {
  const entry = code ? CODES[code] : undefined
  return entry && fill(entry[locale], params)
}

export function connectionMessage(
  kind: keyof typeof CONNECTION,
  locale: Locale = currentLocale(),
): string {
  return CONNECTION[kind][locale]
}

/** The fallback by HTTP status, when the code is unknown. */
export function statusMessage(
  status: number,
  locale: Locale = currentLocale(),
): string {
  const code =
    status === 401
      ? 'not_authenticated'
      : status === 403
        ? 'forbidden'
        : status === 404
          ? 'not_found'
          : status === 409
            ? 'conflict'
            : status === 422
              ? 'invalid_input'
              : status === 429
                ? 'too_many_requests'
                : status === 503
                  ? 'service_unavailable'
                  : status >= 500
                    ? 'internal_error'
                    : 'bad_request'
  return CODES[code][locale]
}
