import test from 'node:test'
import assert from 'node:assert/strict'
import { markdownImageUrl } from '../src/client/markdownImageUrl'

test('resolves a relative destination beside the document', () => {
  assert.equal(
    markdownImageUrl('http://localhost/', '/w/doc.md', 'img/a.png'),
    'http://localhost/api/file?path=%2Fw%2Fimg%2Fa.png',
  )
})

test('keeps a deployment prefix', () => {
  assert.equal(
    markdownImageUrl('https://host/prefix/', '/w/doc.md', 'img/a.png'),
    'https://host/prefix/api/file?path=%2Fw%2Fimg%2Fa.png',
  )
})

test('resolves an absolute workspace path', () => {
  assert.equal(
    markdownImageUrl('http://localhost/', '/w/doc.md', '/abs/pic.png'),
    'http://localhost/api/file?path=%2Fabs%2Fpic.png',
  )
})

test('drops query and fragment before resolving', () => {
  assert.equal(
    markdownImageUrl('http://localhost/', '/w/doc.md', 'img/pic.png?x=1#y'),
    'http://localhost/api/file?path=%2Fw%2Fimg%2Fpic.png',
  )
})

test('rejects unresolved and unsupported destinations', () => {
  assert.equal(markdownImageUrl('http://localhost/', undefined, 'img/pic.png'), undefined)
  assert.equal(markdownImageUrl('http://localhost/', '/w/doc.md', 'https://example.com/x.png'), undefined)
  assert.equal(markdownImageUrl('http://localhost/', '/w/doc.md', 'data:image/png;base64,abc'), undefined)
  assert.equal(markdownImageUrl('http://localhost/', '/w/doc.md', '//host/x.png'), undefined)
  assert.equal(markdownImageUrl('file:///tmp/', '/w/doc.md', '/w/pic.png'), undefined)
})

test('rejects malformed escapes, empty names, and control characters', () => {
  assert.equal(markdownImageUrl('http://localhost/', '/w/doc.md', ''), undefined)
  assert.equal(markdownImageUrl('http://localhost/', '/w/doc.md', 'bad%E0%A4%A.png'), undefined)
  assert.equal(markdownImageUrl('http://localhost/', '/w/doc.md', '/w/%00.png'), undefined)
})

test('accepts a Windows drive path with an http base', () => {
  assert.equal(
    markdownImageUrl('http://localhost/', '/w/doc.md', 'C:\\pics\\a.png'),
    'http://localhost/api/file?path=C%3A%5Cpics%5Ca.png',
  )
})
