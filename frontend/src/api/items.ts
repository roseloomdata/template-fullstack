import type { components } from './schema'
import { request, sendJson } from './client'

export type Item = components['schemas']['ItemOut']
export type ItemCreate = components['schemas']['ItemCreate']
export type ItemUpdate = components['schemas']['ItemUpdate']

export const itemsKey = ['items'] as const

export const listItems = (signal?: AbortSignal) =>
  request<Item[]>('/api/items', { signal })

export const createItem = (body: ItemCreate) =>
  sendJson<Item>('/api/items', 'POST', body)

export const updateItem = (id: string, body: ItemUpdate) =>
  sendJson<Item>(`/api/items/${id}`, 'PATCH', body)

export const deleteItem = (id: string) =>
  request<void>(`/api/items/${id}`, { method: 'DELETE' })
