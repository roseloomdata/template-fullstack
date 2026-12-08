import { ArrowLeftIcon, TagIcon, TrashIcon } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'

import {
  categoriesKey,
  createCategory,
  deleteCategory,
  listCategories,
  type Category,
} from '@/api/categories'
import { patchItems } from '@/api/items'
import { EmptyMessage, EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const byName = (a: Category, b: Category) => a.name.localeCompare(b.name)

/**
 * The example's second resource: the categories items are filed under.
 * Deleting one leaves its items without a category, in the database and in
 * the items already loaded.
 */
export function CategoriesPage() {
  const { t } = useTranslation('categories')
  const common = useTranslation('common').t
  const categories = useQuery({
    queryKey: categoriesKey,
    queryFn: ({ signal }) => listCategories(signal),
  })

  if (categories.isPending) return null
  if (categories.isError)
    return (
      <EmptyState
        title={common('error.title')}
        text={categories.error.message}
        action={
          <Button variant="outline" onClick={() => void categories.refetch()}>
            {common('error.retry')}
          </Button>
        }
      />
    )

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/" />}
          >
            <ArrowLeftIcon />
            {t('back')}
          </Button>
        }
      />
      <NewCategoryForm />
      {categories.data.length === 0 ? (
        <EmptyMessage
          icon={TagIcon}
          title={t('empty.title')}
          className="border-y"
        >
          {t('empty.text')}
        </EmptyMessage>
      ) : (
        <ul className="divide-y border-y">
          {categories.data.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      )}
    </div>
  )
}

function NewCategoryForm() {
  const { t } = useTranslation('categories')
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: (category) => {
      queryClient.setQueryData<Category[]>(categoriesKey, (old = []) =>
        [...old, category].toSorted(byName),
      )
      setName('')
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (name.trim()) create.mutate({ name })
  }

  // A refused name (taken, too long) is said under the field.
  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Input
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            create.reset()
          }}
          placeholder={t('newPlaceholder')}
          aria-label={t('newPlaceholder')}
          aria-invalid={create.isError}
          aria-describedby={create.isError ? 'new-category-error' : undefined}
          maxLength={50}
          className="flex-1"
        />
        <Button type="submit" disabled={!name.trim() || create.isPending}>
          {t('add')}
        </Button>
      </div>
      {create.isError && (
        <p id="new-category-error" className="text-sm text-destructive">
          {create.error.message}
        </p>
      )}
    </form>
  )
}

function CategoryRow({ category }: { category: Category }) {
  const { t } = useTranslation('categories')
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const remove = useMutation({
    mutationFn: () => deleteCategory(category.id),
    onSuccess: () => {
      queryClient.setQueryData<Category[]>(categoriesKey, (old = []) =>
        old.filter((c) => c.id !== category.id),
      )
      // What the database did (ON DELETE SET NULL), done to the loaded items.
      patchItems(queryClient, (item) =>
        item.category?.id === category.id ? { ...item, category: null } : item,
      )
      setConfirming(false)
      toast.success(t('deleted', { name: category.name }))
    },
    onError: (error) => toast.error(error.message),
  })

  return (
    <li className="group flex min-h-12 items-center gap-3 py-1">
      <span className="min-w-0 flex-1 truncate text-sm">{category.name}</span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover-reveal"
        onClick={() => setConfirming(true)}
        aria-label={t('delete', { name: category.name })}
        title={t('delete', { name: category.name })}
      >
        <TrashIcon />
      </Button>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('confirm.title', { name: category.name })}
            </DialogTitle>
            <DialogDescription>{t('confirm.text')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the label is the button's children, which the rule cannot see */}
            <DialogClose render={<Button variant="outline" />}>
              {t('confirm.cancel')}
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => remove.mutate()}
              disabled={remove.isPending}
            >
              {t('confirm.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  )
}
