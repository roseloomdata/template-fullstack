import type { components } from './schema'
import { request, sendJson } from './client'

export type Category = components['schemas']['CategoryOut']
export type CategoryCreate = components['schemas']['CategoryCreate']

export const categoriesKey = ['categories'] as const

/** Every category, by name: a short list, not paginated. */
export const listCategories = (signal?: AbortSignal) =>
  request<Category[]>('/api/categories', { signal })

export const createCategory = (body: CategoryCreate) =>
  sendJson<Category>('/api/categories', 'POST', body)

export const deleteCategory = (id: string) =>
  request<void>(`/api/categories/${id}`, { method: 'DELETE' })
