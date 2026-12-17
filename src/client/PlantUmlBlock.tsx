/**
 * PlantUML fence renderer for the DSH engine.
 *
 * The application's PlantUML plugin exposes the same-origin
 * `/nebula-plantuml/render` route: POST `{ encoded: base64 }` and receive
 * `{ code: 200, data: <base64> }`. The route keeps the backend address and
 * credentials on the Host. When the route is unavailable the fence keeps its
 * source and shows the reason.
 */
import * as React from 'react'
import { withDefaultPlantUmlFont } from './plantumlSource'
import type { Translator } from './types'

const ROUTE = '/nebula-plantuml/render'
const cache = new Map<string, Promise<string>>()

type CodedError = Error & { code?: 'proxy-missing' | 'render-failed' }

function codedError(message: string, code: CodedError['code']): CodedError {
  const error = new Error(message) as CodedError
  error.code = code
  return error
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

async function requestPlantUml(code: string): Promise<string> {
  const response = await fetch(ROUTE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ encoded: toBase64(withDefaultPlantUmlFont(code)) }),
    credentials: 'same-origin',
  })
  let payload: any = null
  try {
    payload = await response.json()
  } catch {
    // Some proxy error pages are not JSON; the status still explains the failure.
  }
  if (response.status === 404 || response.status === 405) {
    throw codedError(`HTTP ${response.status}`, 'proxy-missing')
  }
  if (!response.ok) {
    throw new Error(typeof payload?.message === 'string' ? payload.message : `HTTP ${response.status}`)
  }
  if (payload === null || payload.code !== 200 || typeof payload.data !== 'string' || payload.data === '') {
    throw codedError(
      typeof payload?.message === 'string' ? payload.message : 'PlantUML render failed',
      'render-failed',
    )
  }
  const raw = payload.data.trim()
  if (raw.startsWith('data:')) return raw
  if (raw.startsWith('<svg')) return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`
  return `data:image/png;base64,${raw}`
}

function loadImage(code: string): Promise<string> {
  const existing = cache.get(code)
  if (existing !== undefined) return existing
  const pending = requestPlantUml(code).catch((error) => {
    cache.delete(code)
    throw error
  })
  cache.set(code, pending)
  return pending
}

type Status =
  | { kind: 'loading' }
  | { kind: 'ready'; src: string }
  | { kind: 'error'; message: string; code?: CodedError['code'] }

export function PlantUmlBlock({ code, fallback, t }: {
  code: string
  fallback: React.ReactNode
  t: Translator
}): React.ReactElement {
  const [status, setStatus] = React.useState<Status>({ kind: 'loading' })

  React.useEffect(() => {
    let cancelled = false
    setStatus({ kind: 'loading' })
    loadImage(code)
      .then((src) => {
        if (!cancelled) setStatus({ kind: 'ready', src })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStatus({
            kind: 'error',
            code: (error as CodedError | null)?.code,
            message: error instanceof Error ? error.message : String(error),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [code])

  if (status.kind === 'ready') {
    return (
      <div className="mep-diagram mep-diagram-plantuml">
        <img src={status.src} alt={t('diagram.plantuml.alt')} />
      </div>
    )
  }
  if (status.kind === 'error') {
    const message = status.code === 'proxy-missing'
      ? t('diagram.plantuml.proxyMissing')
      : status.code === 'render-failed'
        ? t('diagram.plantuml.failed')
        : status.message
    return (
      <div className="mep-diagram-failure">
        <div className="mep-diagram-note">{t('diagram.plantuml.error', { message })}</div>
        {fallback}
      </div>
    )
  }
  return <div className="mep-diagram-loading">{t('diagram.loading')}</div>
}
