/**
 * Shared Mermaid runtime loader for both engines.
 *
 * The application's Mermaid diagram plugin injects a UMD script from a
 * same-origin Host route. If its global is already present, reuse it; otherwise
 * try known same-origin vendor routes once and cache the resulting runtime.
 */
export type MermaidRuntime = {
  initialize: (config: Record<string, unknown>) => void
  render: (id: string, text: string) => Promise<{ svg?: string } | string>
}

// Prefer an existing diagram plugin's route, then fall back to this plugin's
// own same-origin route backed by `mermaid/dist/mermaid.min.js`.
const VENDOR_URLS = [
  '/nebula-mermaid/vendor/mermaid.js',
  '/dsh-markdown-enhanced-preview/vendor/mermaid.js',
]

let runtimePromise: Promise<MermaidRuntime> | null = null

function existingRuntime(): MermaidRuntime | null {
  const global = globalThis as unknown as { mermaid?: MermaidRuntime; __mermaid?: MermaidRuntime }
  return global.mermaid ?? global.__mermaid ?? null
}

function injectRuntime(urls: readonly string[]): Promise<MermaidRuntime> {
  return new Promise((resolve, reject) => {
    let index = 0
    const tryNext = (): void => {
      if (index >= urls.length) {
        const error = new Error('Mermaid runtime not found') as Error & { code?: string }
        error.code = 'runtime-missing'
        reject(error)
        return
      }
      const url = urls[index++]
      const script = document.createElement('script')
      script.src = url
      script.async = true
      script.dataset.mepMermaid = '1'
      script.onload = () => {
        const found = existingRuntime()
        if (found !== null) resolve(found)
        else {
          script.remove()
          tryNext()
        }
      }
      script.onerror = () => {
        script.remove()
        tryNext()
      }
      document.head.appendChild(script)
    }
    tryNext()
  })
}

export function loadMermaidRuntime(): Promise<MermaidRuntime> {
  const found = existingRuntime()
  if (found !== null) return Promise.resolve(found)
  if (runtimePromise === null) {
    runtimePromise = injectRuntime(VENDOR_URLS).catch((error) => {
      runtimePromise = null
      throw error
    })
  }
  return runtimePromise
}
