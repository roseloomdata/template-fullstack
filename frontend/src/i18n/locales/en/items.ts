import type fr from '../fr/items'
import type { Translation } from '../../types'

const items = {
  title: 'Items',
  description: 'The template’s example resource: replace it with your domain.',
  categories: 'Categories',
  newPlaceholder: 'New item',
  category: 'Category',
  noCategory: 'No category',
  add: 'Add',
  toggle: 'Mark “{{title}}” as done',
  delete: 'Delete “{{title}}”',
  deleted: 'Item deleted',
  more: 'Show more',
  empty: {
    title: 'No items',
    text: 'Add one with the field above.',
  },
} satisfies Translation<typeof fr>

export default items
