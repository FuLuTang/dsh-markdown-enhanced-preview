/**
 * Unit test runner.
 *
 * The browser sources are TypeScript with extensionless imports, so Node's
 * built-in type stripping cannot load them directly. esbuild bundles each
 * `test/*.test.ts` into a temporary directory, then `node --test` runs the
 * bundled files. Node built-ins stay external.
 */
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const OUTDIR = '.test-dist'

const entries = readdirSync('test')
  .filter(name => name.endsWith('.test.ts'))
  .map(name => join('test', name))

if (entries.length === 0) {
  console.error('test runner: no test/*.test.ts files found')
  process.exit(1)
}

rmSync(OUTDIR, { recursive: true, force: true })
let status = 1
try {
  await build({
    entryPoints: entries,
    outdir: OUTDIR,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    // Keep npm packages (for example the CommonJS `yaml`) as runtime imports;
    // bundling them into ESM breaks their dynamic `require` of Node built-ins.
    packages: 'external',
    sourcemap: false,
    logLevel: 'warning',
  })
  const outputs = readdirSync(OUTDIR)
    .filter(name => name.endsWith('.js'))
    .map(name => join(OUTDIR, name))
  const result = spawnSync(process.execPath, ['--test', ...outputs], { stdio: 'inherit' })
  status = result.status ?? 1
} finally {
  rmSync(OUTDIR, { recursive: true, force: true })
}
process.exit(status)
