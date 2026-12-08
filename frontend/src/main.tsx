import { IconContext } from '@phosphor-icons/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@/i18n'
import App from '@/App.tsx'
import { queryClient } from '@/app/queryClient'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* One stroke for every icon: Phosphor's regular is a 1 px hairline at
        16 px; bold draws 1.5 px. The library's defaults are restated: a
        value given here replaces them all. */}
    <IconContext.Provider
      value={{
        weight: 'bold',
        size: '1em',
        color: 'currentColor',
        mirrored: false,
      }}
    >
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </IconContext.Provider>
  </StrictMode>,
)
