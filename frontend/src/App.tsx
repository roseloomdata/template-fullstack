import { createBrowserRouter, RouterProvider } from 'react-router'

import { AppLayout } from '@/app/AppLayout'
import { RouteError } from '@/app/RouteError'
import { ThemeSync, useTheme } from '@/app/theme'
import { Toaster } from '@/components/ui/sonner'

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    // The first page's code loads behind the background alone.
    HydrateFallback: () => null,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          {
            index: true,
            // Each page is its own chunk, loaded when first opened.
            lazy: async () => ({
              Component: (await import('@/pages/ItemsPage')).ItemsPage,
            }),
          },
          {
            path: 'categories',
            lazy: async () => ({
              Component: (await import('@/pages/CategoriesPage'))
                .CategoriesPage,
            }),
          },
          { path: '*', element: <RouteError /> },
        ],
      },
    ],
  },
])

export default function App() {
  const theme = useTheme()
  return (
    <>
      <ThemeSync />
      <RouterProvider router={router} />
      <Toaster theme={theme === 'auto' ? 'system' : theme} />
    </>
  )
}
