/**
 * Mermaid fence renderer for the DSH engine.
 *
 * The runtime comes from the application's diagram plugin through the shared
 * `mermaidRuntime` loader. When no runtime can be found, the original fence is
 * shown as a code block with the reason instead of an empty box.
 */
import * as React from 'react'
import { loadMermaidRuntime } from './mermaidRuntime'
import type { Translator } from './types'

let sequence = 0

type Status =
  | { kind: 'loading' }
  | { kind: 'ready'; svg: string }
  | { kind: 'error'; message: string; code?: string }

export function MermaidBlock({ code, dark, fallback, t }: {
  code: string
  dark: boolean
  fallback: React.ReactNode
  t: Translator
}): React.ReactElement {
  const [status, setStatus] = React.useState<Status>({ kind: 'loading' })

  React.useEffect(() => {
    let cancelled = false
    const id = `mep-mermaid-${++sequence}`
    setStatus({ kind: 'loading' })
    loadMermaidRuntime()
      .then((mermaid) => {
        mermaid.initialize({
          startOnLoad: false,
          theme: dark ? 'dark' : 'default',
          securityLevel: 'strict',
        })
        return mermaid.render(id, code)
      })
      .then((result) => {
        if (cancelled) return
        const svg = typeof result === 'string' ? result : result?.svg
        if (typeof svg !== 'string' || svg === '') throw new Error('empty diagram')
        setStatus({ kind: 'ready', svg })
      })
      .catch((error: unknown) => {
        // Mermaid can leave its temporary element behind when parsing fails.
        document.getElementById(id)?.remove()
        if (cancelled) return
        setStatus({
          kind: 'error',
          code: (error as { code?: string } | null)?.code,
          message: error instanceof Error ? error.message : String(error),
        })
      })
    return () => {
      cancelled = true
    }
  }, [code, dark])

  if (status.kind === 'ready') {
    return <div className="mep-diagram mep-diagram-mermaid" dangerouslySetInnerHTML={{ __html: status.svg }} />
  }
  if (status.kind === 'error') {
    const message = status.code === 'runtime-missing'
      ? t('diagram.mermaid.runtimeMissing')
      : status.message
    return (
      <div className="mep-diagram-failure">
        <div className="mep-diagram-note">{t('diagram.mermaid.error', { message })}</div>
        {fallback}
      </div>
    )
  }
  return <div className="mep-diagram-loading">{t('diagram.loading')}</div>
}
