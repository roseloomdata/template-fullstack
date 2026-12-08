import type fr from '../fr/categories'
import type { Translation } from '../../types'

const categories = {
  title: 'Categories',
  description: 'The categories items are filed under.',
  back: 'Items',
  newPlaceholder: 'New category',
  add: 'Add',
  delete: 'Delete “{{name}}”',
  deleted: 'Category “{{name}}” deleted',
  confirm: {
    title: 'Delete “{{name}}”?',
    text: 'Its items are kept, without a category. This cannot be undone.',
    cancel: 'Cancel',
    delete: 'Delete',
  },
  empty: {
    title: 'No categories',
    text: 'Create one with the field above.',
  },
} satisfies Translation<typeof fr>

export default categories
