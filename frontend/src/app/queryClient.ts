import { QueryClient } from '@tanstack/react-query'

import { isTransient } from '@/api/client'

// Show cached data instantly, refresh it in the background (stale-while-revalidate).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      // A dropped connection, a timeout or an outage may pass: three more
      // tries, 1 s, 2 s then 4 s apart (with jitter). A 4xx will not fix
      // itself: never retried.
      retry: (count, error) => isTransient(error) && count < 3,
      retryDelay: (attempt) =>
        Math.min(1000 * 2 ** attempt, 15_000) * (0.75 + Math.random() / 2),
    },
    mutations: { retry: false },
  },
})
