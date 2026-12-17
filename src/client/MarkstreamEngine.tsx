/**
 * markstream-vue renderer engine.
 *
 * The Vue app is created once per mount; text, theme and streaming state flow
 * through a shallow reactive ref so paging and auto-refresh update the document
 * without remounting the renderer.
 */
import * as React from 'react'
import { createVueHost, type RendererProps, type VueHost } from './vueHost'
import type { Translator } from './types'

export function MarkstreamEngine({ text, streaming, dark, t }: {
  text: string
  streaming: boolean
  dark: boolean
  t: Translator
}): React.ReactElement {
  const mountRef = React.useRef<HTMLDivElement | null>(null)
  const hostRef = React.useRef<VueHost | null>(null)
  const latest = React.useRef<RendererProps>({ content: text, isDark: dark, final: !streaming })
  latest.current = { content: text, isDark: dark, final: !streaming }

  const [ready, setReady] = React.useState(false)
  const [failed, setFailed] = React.useState<string | null>(null)

  React.useEffect(() => {
    let disposed = false
    createVueHost(latest.current)
      .then((host) => {
        if (disposed) {
          host.unmount()
          return
        }
        hostRef.current = host
        host.props.value = latest.current
        if (mountRef.current !== null) host.mount(mountRef.current)
        setReady(true)
      })
      .catch((error: unknown) => {
        if (!disposed) setFailed(error instanceof Error ? error.message : String(error))
      })
    return () => {
      disposed = true
      const host = hostRef.current
      hostRef.current = null
      host?.unmount()
    }
  }, [])

  React.useEffect(() => {
    const host = hostRef.current
    if (host !== null) host.props.value = { content: text, isDark: dark, final: !streaming }
  }, [text, dark, streaming])

  return (
    <div className="mep-engine mep-engine-markstream">
      {failed !== null
        ? <div className="mep-empty" role="status">{t('engine.loadError', { message: failed })}</div>
        : null}
      {!ready && failed === null
        ? <div className="mep-empty" role="status">{t('engine.loading')}</div>
        : null}
      <div ref={mountRef} className="mep-markstream-mount" />
    </div>
  )
}
