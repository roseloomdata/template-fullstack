import type fr from '../fr/items'
import type { Translation } from '../../types'

const items = {
  title: 'Items',
  description: 'The template’s example resource: replace it with your domain.',
  newPlaceholder: 'New item',
  add: 'Add',
  toggle: 'Mark “{{title}}” as done',
  delete: 'Delete “{{title}}”',
  deleted: 'Item deleted',
  count_one: '{{count}} item',
  count_other: '{{count}} items',
  empty: {
    title: 'No items',
    text: 'Add one with the field above.',
  },
} satisfies Translation<typeof fr>

export default items
