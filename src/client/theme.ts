/**
 * Host theme detection.
 *
 * The application marks dark mode with `body[data-ds-dark-theme]`; all theme
 * tokens cascade from that attribute. A non-session panel receives no theme
 * value, so this observes the attribute and re-renders the Vue bridge when it
 * changes.
 */
import { useEffect, useState } from 'react'

function isDark(): boolean {
  if (typeof document === 'undefined' || document.body === null) return false
  return document.body.hasAttribute('data-ds-dark-theme')
}

export function useHostTheme(): boolean {
  const [dark, setDark] = useState(isDark)

  useEffect(() => {
    if (typeof document === 'undefined' || document.body === null) return
    const sync = () => setDark(isDark())
    const observer = new MutationObserver(sync)
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
    sync()
    return () => observer.disconnect()
  }, [])

  return dark
}
