/**
 * Host half: the enhanced preview is a browser-side document renderer. The
 * document owner (dsh-client-ui-sidebar-documentpreview) keeps file reading,
 * paging, refresh and tab state; this plugin only adds a renderer body and a
 * toolbar action, so the Host half only declares the plugin identity.
 */
export const name = 'dsh-markdown-enhanced-preview'

export function apply() {
  console.log('[dsh-markdown-enhanced-preview] host half loaded')
}
