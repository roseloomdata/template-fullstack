import { ListChecksIcon, TagIcon, TrashIcon } from '@phosphor-icons/react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { categoriesKey, listCategories, type Category } from '@/api/categories'
import {
  createItem,
  deleteItem,
  itemsKey,
  listItems,
  patchItems,
  prependItem,
  updateItem,
  type Item,
} from '@/api/items'
import { EmptyMessage, EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

/**
 * The template's example page: a paginated list read with TanStack Query
 * and changed in place (each action patches the cache, no refetch of the
 * whole page). Replace it with your own.
 */
export function ItemsPage() {
  const { t } = useTranslation('items')
  const common = useTranslation('common').t
  // Page by page, newest first: the next page starts at the cursor the
  // last one gave.
  const items = useInfiniteQuery({
    queryKey: itemsKey,
    queryFn: ({ pageParam, signal }) => listItems(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
  const categories = useQuery({
    queryKey: categoriesKey,
    queryFn: ({ signal }) => listCategories(signal),
  })

  // Nothing is drawn until the data is there: the page appears whole.
  if (items.isPending || categories.isPending) return null
  if (items.isError || categories.isError)
    return (
      <EmptyState
        title={common('error.title')}
        text={(items.error ?? categories.error)?.message ?? ''}
        action={
          <Button
            variant="outline"
            onClick={() => {
              void items.refetch()
              void categories.refetch()
            }}
          >
            {common('error.retry')}
          </Button>
        }
      />
    )

  const list = items.data.pages.flatMap((page) => page.items)
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/categories" />}
          >
            <TagIcon />
            {t('categories')}
          </Button>
        }
      />
      <NewItemForm categories={categories.data} />
      <section className="flex flex-col gap-4">
        {list.length === 0 ? (
          <EmptyMessage
            icon={ListChecksIcon}
            title={t('empty.title')}
            className="border-y"
          >
            {t('empty.text')}
          </EmptyMessage>
        ) : (
          <ul className="divide-y border-y">
            {list.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </ul>
        )}
        {items.hasNextPage && (
          <Button
            variant="outline"
            className="self-center"
            onClick={() => void items.fetchNextPage()}
            disabled={items.isFetchingNextPage}
          >
            {t('more')}
          </Button>
        )}
      </section>
    </div>
  )
}

function NewItemForm({ categories }: { categories: Category[] }) {
  const { t } = useTranslation('items')
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const choices = [
    { value: null, label: t('noCategory') },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ]
  const create = useMutation({
    mutationFn: createItem,
    onSuccess: (item) => {
      prependItem(queryClient, item)
      setTitle('')
    },
    onError: (error) => toast.error(error.message),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (title.trim()) create.mutate({ title, category_id: categoryId })
  }

  // Phones: the title on its own line, the category and the button below.
  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
    >
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('newPlaceholder')}
        aria-label={t('newPlaceholder')}
        maxLength={200}
        className="col-span-2 sm:col-span-1"
      />
      <Select items={choices} value={categoryId} onValueChange={setCategoryId}>
        <SelectTrigger className="w-full" aria-label={t('category')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {choices.map((choice) => (
            <SelectItem key={choice.value ?? ''} value={choice.value}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" disabled={!title.trim() || create.isPending}>
        {t('add')}
      </Button>
    </form>
  )
}

function ItemRow({ item }: { item: Item }) {
  const { t } = useTranslation('items')
  const queryClient = useQueryClient()
  const put = (next: Item) =>
    patchItems(queryClient, (i) => (i.id === item.id ? next : i))

  const toggle = useMutation({
    mutationFn: (done: boolean) => updateItem(item.id, { done }),
    // Optimistic: ticked at once, put back if the server refuses.
    onMutate: (done) => put({ ...item, done }),
    onSuccess: put,
    onError: (error) => {
      put(item)
      toast.error(error.message)
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteItem(item.id),
    onSuccess: () => {
      patchItems(queryClient, (i) => (i.id === item.id ? null : i))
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
      {item.category && (
        <Badge variant="outline" className="max-w-32">
          <span className="truncate">{item.category.name}</span>
        </Badge>
      )}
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
