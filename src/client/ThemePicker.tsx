/**
 * Palette button + floating theme picker popover for the preview toolbar.
 *
 * Lets the user choose separate One Markdown themes for light and dark mode.
 * Hovering (or focusing) a theme temporarily previews its CSS inside the
 * document preview; clicking persists the selection for that mode.
 */
import * as React from 'react'
import { createPortal } from 'react-dom'
import { useHostTheme } from './theme'
import {
  clearThemePreview,
  setThemeForMode,
  setThemePreview,
  useThemeState,
} from './themePreferences'
import {
  DEFAULT_THEME_ID,
  getThemesByMode,
  type PreviewTheme,
  type ThemeMode,
} from './themes'
import type { Translator } from './types'

function PaletteIcon(): React.ReactElement {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="13.5" cy="6.5" r="0.8" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r="0.8" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r="0.8" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r="0.8" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  )
}

function ThemeSwatch({ theme }: { theme: PreviewTheme | null }): React.ReactElement {
  if (theme === null) {
    return (
      <span className="mep-theme-swatch mep-theme-swatch-default" aria-hidden="true" />
    )
  }
  const { bg, h1, link } = theme.palette
  return (
    <span className="mep-theme-swatch" style={{ backgroundColor: bg }} aria-hidden="true">
      <span className="mep-theme-swatch-dot" style={{ backgroundColor: h1 }} />
      <span className="mep-theme-swatch-dot" style={{ backgroundColor: link }} />
    </span>
  )
}

export function ThemePicker({ t }: { t: Translator }): React.ReactElement {
  const hostDark = useHostTheme()
  const themeState = useThemeState()
  const [open, setOpen] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<ThemeMode>(hostDark ? 'dark' : 'light')
  const [coords, setCoords] = React.useState<{ top: number; right: number }>({ top: 0, right: 0 })

  const buttonRef = React.useRef<HTMLButtonElement | null>(null)
  const popoverRef = React.useRef<HTMLDivElement | null>(null)

  const updatePosition = React.useCallback((): void => {
    const btn = buttonRef.current
    if (btn === null) return
    const rect = btn.getBoundingClientRect()
    const right = Math.max(8, window.innerWidth - rect.right)
    const top = Math.min(window.innerHeight - 120, rect.bottom + 6)
    setCoords({ top: Math.max(8, top), right })
  }, [])

  const close = React.useCallback((): void => {
    setOpen(false)
    clearThemePreview()
  }, [])

  const toggle = React.useCallback((): void => {
    setOpen((prev) => {
      if (prev) {
        clearThemePreview()
        return false
      }
      setActiveTab(hostDark ? 'dark' : 'light')
      updatePosition()
      return true
    })
  }, [hostDark, updatePosition])

  React.useEffect(() => {
    if (!open) return
    updatePosition()
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node | null
      if (target === null) return
      if (buttonRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      close()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close()
        buttonRef.current?.focus()
      }
    }
    const onReposition = (): void => updatePosition()

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onReposition)
    window.addEventListener('scroll', onReposition, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onReposition)
      window.removeEventListener('scroll', onReposition, true)
    }
  }, [open, close, updatePosition])

  React.useEffect(() => () => {
    clearThemePreview()
  }, [])

  const savedId = activeTab === 'dark' ? themeState.dark : themeState.light
  const items = React.useMemo(() => getThemesByMode(activeTab), [activeTab])
  const hasCustomTheme = themeState.light !== DEFAULT_THEME_ID || themeState.dark !== DEFAULT_THEME_ID

  const popover = open && typeof document !== 'undefined'
    ? createPortal(
        <div
          ref={popoverRef}
          className="mep-theme-popover"
          role="dialog"
          aria-label={t('theme.panelTitle')}
          style={{ top: `${coords.top}px`, right: `${coords.right}px` }}
          onMouseLeave={clearThemePreview}
        >
          <div className="mep-theme-tabs" role="tablist" aria-label={t('theme.modeLabel')}>
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={activeTab === mode}
                className={`mep-theme-tab${activeTab === mode ? ' is-active' : ''}`}
                onClick={() => {
                  clearThemePreview()
                  setActiveTab(mode)
                }}
              >
                {t(mode === 'light' ? 'theme.light' : 'theme.dark')}
              </button>
            ))}
          </div>

          <div
            className="mep-theme-list"
            role="listbox"
            aria-label={t(activeTab === 'light' ? 'theme.light' : 'theme.dark')}
          >
            <button
              type="button"
              role="option"
              aria-selected={savedId === DEFAULT_THEME_ID}
              className={`mep-theme-item${savedId === DEFAULT_THEME_ID ? ' is-selected' : ''}`}
              onMouseEnter={() => setThemePreview(activeTab, DEFAULT_THEME_ID)}
              onFocus={() => setThemePreview(activeTab, DEFAULT_THEME_ID)}
              onClick={() => {
                setThemeForMode(activeTab, DEFAULT_THEME_ID)
                setOpen(false)
              }}
            >
              <ThemeSwatch theme={null} />
              <span className="mep-theme-name">{t('theme.default')}</span>
              {savedId === DEFAULT_THEME_ID ? <span className="mep-theme-check" aria-hidden="true">✓</span> : null}
            </button>

            {items.map((theme) => {
              const selected = savedId === theme.id
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-mep-theme-option={theme.id}
                  className={`mep-theme-item${selected ? ' is-selected' : ''}`}
                  onMouseEnter={() => setThemePreview(activeTab, theme.id)}
                  onFocus={() => setThemePreview(activeTab, theme.id)}
                  onClick={() => {
                    setThemeForMode(activeTab, theme.id)
                    setOpen(false)
                  }}
                >
                  <ThemeSwatch theme={theme} />
                  <span className="mep-theme-name">{theme.name}</span>
                  {selected ? <span className="mep-theme-check" aria-hidden="true">✓</span> : null}
                </button>
              )
            })}
          </div>

          <div className="mep-theme-hint">{t('theme.hint')}</div>
        </div>,
        document.body,
      )
    : null

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`mep-tool mep-tool-icon${open || hasCustomTheme ? ' is-active' : ''}`}
        data-mep-theme-toggle
        aria-label={t('theme.buttonAria')}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={t('theme.buttonTitle')}
        onClick={toggle}
      >
        <PaletteIcon />
      </button>
      {popover}
    </>
  )
}
