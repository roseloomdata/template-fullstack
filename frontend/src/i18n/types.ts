/** The same keys as the French source, every leaf a string. */
export type Translation<T> = {
  [K in keyof T]: T[K] extends string ? string : Translation<T[K]>
}

export type Locale = 'fr' | 'en'

export const LOCALES: readonly Locale[] = ['fr', 'en']
