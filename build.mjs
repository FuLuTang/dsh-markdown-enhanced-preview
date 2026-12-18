/**
 * Build both halves of dsh-markdown-enhanced-preview.
 *
 * Host half: plain ESM (only declares the plugin identity).
 * Client half: the DSH frozen-module format. `react` and `react-dom` come from
 * the page module table; the host renderer primitives are required lazily by
 * package id so a missing host export can fall back instead of blanking the
 * whole preview. markstream-vue, Vue, KaTeX, yaml and the markstream stylesheet
 * are bundled so the browser needs no bare-specifier resolution.
 */
import { build } from 'esbuild'
import { readFileSync, rmSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const VERSION = String(pkg.version ?? '0.0.0')

rmSync('lib', { recursive: true, force: true })

const BANNER = `window.__ModuleLoader__.load({
\tid: ${JSON.stringify(pkg.name)},
\tfactory: (require) => {
\t\tvar module = { exports: {} };
\t\tvar exports = module.exports;`

const FOOTER = `return module.exports;
\t}
});`

await build({
  entryPoints: ['src/index.ts'],
  outfile: 'lib/index.js',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"', __MP_VERSION__: JSON.stringify(VERSION) },
})

await build({
  entryPoints: ['src/client/index.tsx'],
  outfile: 'lib/client.js',
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2020',
  jsx: 'transform',
  sourcemap: false,
  minify: process.env.MP_NO_MINIFY !== '1',
  define: {
    'process.env.NODE_ENV': '"production"',
    __MP_VERSION__: JSON.stringify(VERSION),
  },
  // Shared with the page: never bundle a second React.
  // Optional engine peers: markstream-vue loads these through `await import(...)`
  // inside try/catch and treats a failed import as "feature absent".
  // The host renderer primitives are requested at runtime from the module table
  // inside a try/catch, so the plugin can fall back when the host changes.
  external: [
    'react', 'react-dom', 'react/jsx-runtime',
    '@deepseek-ai/dsh-client-ui-primitives',
    'mermaid', 'katex/dist/contrib/mhchem', 'stream-diffs/markstream',
    '@terrastruct/d2', '@antv/infographic', '@d2lang/d2',
  ],
  // `markstream-vue/index.css` is imported as text and injected into a style tag.
  loader: { '.css': 'text' },
  banner: { js: BANNER },
  footer: { js: FOOTER },
  logLevel: 'warning',
})

const client = readFileSync('lib/client.js', 'utf8')
if (!client.includes(JSON.stringify(pkg.name))) {
  console.error(`构建失败：lib/client.js 未以包名 ${pkg.name} 注册`)
  process.exit(1)
}
if (!client.startsWith('window.__ModuleLoader__.load(')) {
  console.error('构建失败：lib/client.js 缺少 __ModuleLoader__ 包装（banner 未生效）')
  process.exit(1)
}
if (!client.includes('sidebar.right.tab.document')) {
  console.error('构建失败：lib/client.js 缺少 document preview slot 注册')
  process.exit(1)
}
if (!client.includes('dsh-client-ui-primitives')) {
  console.error('构建失败：lib/client.js 缺少宿主 MarkdownText 的运行时引用')
  process.exit(1)
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`
console.log(`✓ host   lib/index.js   ${kb(readFileSync('lib/index.js').length)}`)
console.log(`✓ client lib/client.js  ${kb(readFileSync('lib/client.js').length)}`)
