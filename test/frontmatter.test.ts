import test from 'node:test'
import assert from 'node:assert/strict'
import { extractCitationSources, parseFrontmatterObject, splitFrontmatter } from '../src/client/frontmatter'

test('splits a leading YAML block from the body', () => {
  assert.deepEqual(
    splitFrontmatter('---\ntitle: Example\ncitations:\n  - https://example.com/a\n---\n# Body\n'),
    {
      source: 'title: Example\ncitations:\n  - https://example.com/a',
      body: '# Body\n',
    },
  )
})

test('accepts CRLF, a BOM, and a `...` closing line', () => {
  assert.deepEqual(splitFrontmatter('\uFEFF---\r\ntitle: Hi\r\n...\r\nbody'), {
    source: 'title: Hi',
    body: 'body',
  })
})

test('accepts an empty frontmatter block', () => {
  assert.deepEqual(splitFrontmatter('---\n---\nbody'), { source: '', body: 'body' })
})

test('requires the opening fence on the first line and a closing fence', () => {
  assert.equal(splitFrontmatter('\ntext\n---\ntitle: Hi\n---\n'), undefined)
  assert.equal(splitFrontmatter('---\ntitle: Hi\nbody'), undefined)
})

test('parses a mapping, reports an empty block, and rejects other YAML', () => {
  assert.deepEqual(parseFrontmatterObject('title: Hi\ncitations: [https://example.com/a]'), {
    title: 'Hi',
    citations: ['https://example.com/a'],
  })
  assert.deepEqual(parseFrontmatterObject(''), {})
  assert.equal(parseFrontmatterObject('- a\n- b'), undefined)
  assert.equal(parseFrontmatterObject('a: [1'), undefined)
})

test('reads frontmatter citations before a reference section', () => {
  const text = [
    '---',
    'citations:',
    '  - https://example.com/front',
    '---',
    '[citation:1]',
    '',
    '## References',
    '1. [Fallback](https://example.com/fallback)',
    '',
  ].join('\n')
  assert.deepEqual(extractCitationSources(text, splitFrontmatter(text)), ['https://example.com/front'])
})

test('reads an indexed citation mapping', () => {
  const text = '---\ncitations:\n  1: https://example.com/a\n  2: https://example.com/b\n---\nbody\n'
  assert.deepEqual(extractCitationSources(text, splitFrontmatter(text)), [
    'https://example.com/a',
    'https://example.com/b',
  ])
})

test('reads a block scalar with one URL per line', () => {
  const text = '---\nsources: |\n  https://example.com/a\n  https://example.com/b\n---\nbody\n'
  assert.deepEqual(extractCitationSources(text, splitFrontmatter(text)), [
    'https://example.com/a',
    'https://example.com/b',
  ])
})

test('splits comma-separated URLs but keeps a comma inside one URL', () => {
  const list = '---\ncitations: https://example.com/a, https://example.com/b\n---\nbody\n'
  assert.deepEqual(extractCitationSources(list, splitFrontmatter(list)), [
    'https://example.com/a',
    'https://example.com/b',
  ])

  const single = '---\ncitations: https://example.com/a,b.png\n---\nbody\n'
  assert.deepEqual(extractCitationSources(single, splitFrontmatter(single)), [
    'https://example.com/a,b.png',
  ])
})

test('an empty frontmatter citation list falls through to the reference section', () => {
  const text = '---\ncitations: []\n---\nbody\n\n## References\n1. [A](https://example.com/a)\n'
  assert.deepEqual(extractCitationSources(text, splitFrontmatter(text)), ['https://example.com/a'])
})

test('unwraps the last reference heading in Chinese and English', () => {
  for (const heading of ['## 引用', '## 参考资料', '### References', '#### Citations', '## Sources']) {
    const text = `body\n\n${heading}\n1. [A](https://example.com/a)\n- https://example.com/b\n`
    assert.deepEqual(
      extractCitationSources(text, splitFrontmatter(text)),
      ['https://example.com/a', 'https://example.com/b'],
      heading,
    )
  }
})

test('ignores reference headings inside fenced code and non-list links', () => {
  const fenced = '```md\n## References\n1. [A](https://example.com/a)\n```\nbody\n'
  assert.deepEqual(extractCitationSources(fenced, splitFrontmatter(fenced)), [])

  const loose = '## References\nSee [A](https://example.com/a) for details.\n'
  assert.deepEqual(extractCitationSources(loose, splitFrontmatter(loose)), [])
})

test('rejects non-http sources', () => {
  const text = '## References\n1. [A](file:///tmp/a.md)\n2. [B](https://example.com/b)\n'
  assert.deepEqual(extractCitationSources(text, splitFrontmatter(text)), ['https://example.com/b'])
})
