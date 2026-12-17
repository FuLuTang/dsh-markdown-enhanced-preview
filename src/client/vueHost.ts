/**
 * Mount markstream-vue's `MarkdownRender` (a Vue component) inside the React
 * document body.
 *
 * The renderer and its stylesheet are bundled with this plugin. Props flow
 * through a shallow reactive ref so content updates never recreate the Vue
 * app; unmounting disposes every component effect it created.
 */
import * as Vue from 'vue'
import { loadMermaidRuntime } from './mermaidRuntime'

export type RendererApi = {
  MarkdownRender: unknown
  enableKatex: () => void
  enableMermaid: (loader?: () => Promise<unknown> | unknown) => void
  setDefaultMathOptions: (options: Record<string, unknown>) => void
}

export type RendererProps = {
  content: string
  isDark: boolean
  final: boolean
}

let apiPromise: Promise<RendererApi> | null = null

export function loadRenderer(): Promise<RendererApi> {
  if (apiPromise === null) {
    apiPromise = import('markstream-vue').then((mod: any) => {
      const api: RendererApi = {
        MarkdownRender: mod.MarkdownRender ?? mod.default,
        enableKatex: mod.enableKatex ?? (() => {}),
        enableMermaid: mod.enableMermaid ?? (() => {}),
        setDefaultMathOptions: mod.setDefaultMathOptions ?? (() => {}),
      }
      api.enableKatex()
      api.enableMermaid(() => loadMermaidRuntime())
      api.setDefaultMathOptions({ throwOnError: false, strict: 'ignore' })
      return api
    })
  }
  return apiPromise
}

function toVueProps(props: RendererProps): Record<string, unknown> {
  return {
    content: props.content,
    final: props.final,
    isDark: props.isDark,
    typewriter: false,
    fade: false,
    batchRendering: false,
    codeBlockStream: !props.final,
    renderCodeBlocksAsPre: false,
    mode: 'docs',
    showTooltips: true,
    htmlPolicy: 'safe',
    codeBlockDarkTheme: 'vitesse-dark',
    codeBlockLightTheme: 'vitesse-light',
  }
}

export type VueHost = {
  props: Vue.ShallowRef<RendererProps>
  mount: (container: HTMLElement) => void
  unmount: () => void
}

export async function createVueHost(initial: RendererProps): Promise<VueHost> {
  const api = await loadRenderer()
  const props = Vue.shallowRef<RendererProps>(initial)

  let app: Vue.App | null = null
  let container: HTMLElement | null = null

  return {
    props,
    mount(target: HTMLElement) {
      if (app !== null) return
      container = document.createElement('div')
      container.className = 'markstream-vue'
      target.appendChild(container)
      app = Vue.createApp({
        render() {
          return Vue.h(api.MarkdownRender as any, toVueProps(props.value))
        },
      })
      app.mount(container)
    },
    unmount() {
      if (app !== null) {
        app.unmount()
        app = null
      }
      if (container !== null) {
        container.remove()
        container = null
      }
    },
  }
}
