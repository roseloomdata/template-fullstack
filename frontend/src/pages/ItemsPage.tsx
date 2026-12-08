import { ListChecksIcon, TrashIcon } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import {
  createItem,
  deleteItem,
  itemsKey,
  listItems,
  updateItem,
  type Item,
} from '@/api/items'
import { EmptyMessage, EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/**
 * The template's example page: a list read with TanStack Query and changed
 * in place (each action patches the cache, no refetch of the whole page).
 * Replace it with your own.
 */
export function ItemsPage() {
  const { t } = useTranslation('items')
  const common = useTranslation('common').t
  const items = useQuery({
    queryKey: itemsKey,
    queryFn: ({ signal }) => listItems(signal),
  })

  // Nothing is drawn until the data is there: the page appears whole.
  if (items.isPending) return null
  if (items.isError)
    return (
      <EmptyState
        title={common('error.title')}
        text={items.error.message}
        action={
          <Button variant="outline" onClick={() => void items.refetch()}>
            {common('error.retry')}
          </Button>
        }
      />
    )

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t('title')} description={t('description')} />
      <NewItemForm />
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">
          {t('count', { count: items.data.length })}
        </p>
        {items.data.length === 0 ? (
          <EmptyMessage
            icon={ListChecksIcon}
            title={t('empty.title')}
            className="border-y"
          >
            {t('empty.text')}
          </EmptyMessage>
        ) : (
          <ul className="divide-y border-y">
            {items.data.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function NewItemForm() {
  const { t } = useTranslation('items')
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const create = useMutation({
    mutationFn: createItem,
    onSuccess: (item) => {
      queryClient.setQueryData<Item[]>(itemsKey, (old = []) => [item, ...old])
      setTitle('')
    },
    onError: (error) => toast.error(error.message),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (title.trim()) create.mutate({ title })
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('newPlaceholder')}
        aria-label={t('newPlaceholder')}
        maxLength={200}
        className="flex-1"
      />
      <Button type="submit" disabled={!title.trim() || create.isPending}>
        {t('add')}
      </Button>
    </form>
  )
}

function ItemRow({ item }: { item: Item }) {
  const { t } = useTranslation('items')
  const queryClient = useQueryClient()
  const patch = (change: (items: Item[]) => Item[]) =>
    queryClient.setQueryData<Item[]>(itemsKey, (old = []) => change(old))

  const toggle = useMutation({
    mutationFn: (done: boolean) => updateItem(item.id, { done }),
    // Optimistic: ticked at once, put back if the server refuses.
    onMutate: (done) =>
      patch((items) =>
        items.map((i) => (i.id === item.id ? { ...i, done } : i)),
      ),
    onError: (error) => {
      patch((items) => items.map((i) => (i.id === item.id ? item : i)))
      toast.error(error.message)
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteItem(item.id),
    onSuccess: () => {
      patch((items) => items.filter((i) => i.id !== item.id))
      toast.success(t('deleted'))
    },
    onError: (error) => toast.error(error.message),
  })

  return (
    <li className="group flex min-h-12 items-center gap-3 py-1">
      <Checkbox
        checked={item.done}
        onCheckedChange={(done) => toggle.mutate(done)}
        aria-label={t('toggle', { title: item.title })}
      />
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-sm',
          item.done && 'text-muted-foreground line-through',
        )}
      >
        {item.title}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover-reveal"
        onClick={() => remove.mutate()}
        disabled={remove.isPending}
        aria-label={t('delete', { title: item.title })}
        title={t('delete', { title: item.title })}
      >
        <TrashIcon />
      </Button>
    </li>
  )
}
