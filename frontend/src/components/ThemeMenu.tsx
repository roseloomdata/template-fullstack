import { DesktopIcon, MoonIcon, SunIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { setTheme, THEMES, useTheme, type Theme } from '@/app/theme'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const ICONS = { light: SunIcon, dark: MoonIcon, auto: DesktopIcon }

/** Light, dark or automatic, kept in this browser (app/theme.ts). */
export function ThemeMenu() {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const Current = ICONS[theme]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('theme.label')}
            title={t('theme.label')}
          />
        }
      >
        <Current />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => setTheme(value as Theme)}
        >
          {THEMES.map((value) => {
            const Glyph = ICONS[value]
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <Glyph />
                {t(`theme.${value}`)}
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
