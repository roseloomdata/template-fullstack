import type { InfiniteData, QueryClient } from '@tanstack/react-query'

import type { components } from './schema'
import { request, sendJson } from './client'

export type Item = components['schemas']['ItemOut']
export type ItemCreate = components['schemas']['ItemCreate']
export type ItemUpdate = components['schemas']['ItemUpdate']
export type ItemPage = components['schemas']['Page_ItemOut_']

export const itemsKey = ['items'] as const

/** One page of items, newest first; `cursor` is the previous page's
 *  `next_cursor` (backend/app/core/pagination.py). */
export const listItems = (cursor: string | null, signal?: AbortSignal) =>
  request<ItemPage>(
    cursor ? `/api/items?cursor=${encodeURIComponent(cursor)}` : '/api/items',
    { signal },
  )

export const createItem = (body: ItemCreate) =>
  sendJson<Item>('/api/items', 'POST', body)

export const updateItem = (id: string, body: ItemUpdate) =>
  sendJson<Item>(`/api/items/${id}`, 'PATCH', body)

export const deleteItem = (id: string) =>
  request<void>(`/api/items/${id}`, { method: 'DELETE' })

type ItemPages = InfiniteData<ItemPage, string | null>

/**
 * Changes the loaded items in place, on every page: `change` returns the
 * item as it now is, or null to take it out. Nothing is refetched.
 */
export function patchItems(
  queryClient: QueryClient,
  change: (item: Item) => Item | null,
) {
  queryClient.setQueryData<ItemPages>(itemsKey, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.flatMap((item) => change(item) ?? []),
          })),
        }
      : data,
  )
}

/** Puts a new item at the top of the first page. */
export function prependItem(queryClient: QueryClient, item: Item) {
  queryClient.setQueryData<ItemPages>(itemsKey, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page, index) =>
            index === 0 ? { ...page, items: [item, ...page.items] } : page,
          ),
        }
      : data,
  )
}
