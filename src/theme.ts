import { useEffect, useState } from 'react'

/** Colours for each id are in themes.css. 'system' follows the computer. */
export const THEMES = [
  { id: 'system', name: 'Match computer' },
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
  { id: 'dracula', name: 'Dracula' },
  { id: 'nord', name: 'Nord' },
  { id: 'tokyo', name: 'Tokyo Night' },
  { id: 'gruvbox', name: 'Gruvbox' },
  { id: 'mocha', name: 'Catppuccin Mocha' },
  { id: 'latte', name: 'Catppuccin Latte' },
  { id: 'solarized', name: 'Solarized Light' },
  { id: 'petrol', name: 'Petrol' },
] as const
export type ThemeId = (typeof THEMES)[number]['id']

// Separate from the board's key, so themes never touch the saved cards.
const KEY = 'kanban-theme'
const darkMode = window.matchMedia('(prefers-color-scheme: dark)')

const toThemeId = (value: string | null): ThemeId => THEMES.find((t) => t.id === value)?.id ?? 'system'

function load(): ThemeId {
  try {
    return toThemeId(localStorage.getItem(KEY))
  } catch {
    return 'system'
  }
}

export const resolve = (id: ThemeId) => (id === 'system' ? (darkMode.matches ? 'dark' : 'light') : id)

const apply = (id: ThemeId) => {
  document.documentElement.dataset.theme = resolve(id)
}

// Runs before the first render, so the page never shows the wrong theme.
apply(load())

export function useTheme() {
  const [theme, setTheme] = useState(load)

  useEffect(() => {
    apply(theme)
    const onSystemChange = () => apply(theme)
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setTheme(toThemeId(e.newValue))
    }
    darkMode.addEventListener('change', onSystemChange)
    window.addEventListener('storage', onStorage)
    return () => {
      darkMode.removeEventListener('change', onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [theme])

  const choose = (id: ThemeId) => {
    setTheme(id)
    try {
      localStorage.setItem(KEY, id)
    } catch {
      // Storage is blocked: the theme still applies until the page closes.
    }
  }
  return { theme, choose }
}
