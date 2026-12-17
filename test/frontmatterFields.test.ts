import test from 'node:test'
import assert from 'node:assert/strict'
import { parseFrontmatterFields } from '../src/client/frontmatterFields'

test('keeps authored scalars and collection blocks', () => {
  const source = [
    'version: 1.0',
    'id: 12345678901234567',
    'flag: true',
    'title: "Hello world"',
    'list:',
    '  - a',
    '  - b',
    'summary: >',
    '  first line',
    '  second line',
    '',
  ].join('\n')
  assert.deepEqual(parseFrontmatterFields(source)?.map(field => [field.key, field.value, field.block]), [
    ['version', '1.0', false],
    ['id', '12345678901234567', false],
    ['flag', 'true', false],
    ['title', 'Hello world', false],
    ['list', '- a\n- b', true],
    ['summary', 'first line second line', false],
  ])
})

test('handles empty, invalid, and non-mapping documents', () => {
  assert.deepEqual(parseFrontmatterFields(''), [])
  assert.equal(parseFrontmatterFields('a: [1'), undefined)
  assert.equal(parseFrontmatterFields('- a\n- b'), undefined)
})
