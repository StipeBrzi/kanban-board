import { type ThemeId, THEMES, useTheme } from './theme'

/** A tiny board drawn in the theme's own colours. */
function Preview({ theme }: { theme: string }) {
  return (
    <span className="preview" data-theme={theme} aria-hidden="true">
      <span className="preview-column">
        <i data-color="yellow" />
        <i data-color="blue" />
      </span>
      <span className="preview-column">
        <i data-color="pink" />
      </span>
      <span className="preview-column">
        <i data-color="green" />
        <i data-color="white" />
      </span>
    </span>
  )
}

function ThemeOption({ id, name, checked, onChoose }: { id: ThemeId; name: string; checked: boolean; onChoose: () => void }) {
  return (
    <label className="theme-option">
      <input type="radio" name="theme" checked={checked} onChange={onChoose} />
      {id === 'system' ? (
        <span className="preview-pair">
          <Preview theme="light" />
          <Preview theme="dark" />
        </span>
      ) : (
        <Preview theme={id} />
      )}
      {name}
    </label>
  )
}

export function ThemeMenu() {
  const { theme, choose } = useTheme()
  return (
    <>
      <button className="quiet theme-button" popoverTarget="theme-menu">
        <span className="dots" aria-hidden="true">
          <i data-color="yellow" />
          <i data-color="pink" />
          <i data-color="blue" />
        </span>
        Theme
      </button>
      <div id="theme-menu" popover="auto" role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <ThemeOption key={t.id} id={t.id} name={t.name} checked={t.id === theme} onChoose={() => choose(t.id)} />
        ))}
      </div>
    </>
  )
}
