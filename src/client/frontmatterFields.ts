/**
 * Top-level frontmatter fields resolved from the YAML syntax tree.
 *
 * Matches the built-in Markdown preview: string scalars show their resolved
 * value, while numbers, aliases, and collections keep their authored text so
 * `1.0` stays `1.0` and large integers are not rounded by a JS number.
 */
import { isMap, isNode, isScalar, parseDocument } from 'yaml'

export interface FrontmatterField {
  key: string
  value: string
  /** True for a collection or alias value, which keeps its authored YAML block. */
  block: boolean
}

function nodeText(source: string, node: unknown): string {
  if (isScalar(node) && typeof node.value === 'string') return node.value.trimEnd()
  if (!isNode(node)) return ''
  const [start, end] = node.range ?? [0, 0]
  const indent = start - source.lastIndexOf('\n', start - 1) - 1
  return source.slice(start, end).replace(new RegExp(`\\n {0,${indent}}`, 'gu'), '\n').trimEnd()
}

/**
 * Parse the YAML frontmatter into top-level fields.
 * @param source - YAML between the frontmatter delimiters.
 * @returns the fields, `[]` for an empty block, or `undefined` for invalid YAML and non-mapping documents.
 */
export function parseFrontmatterFields(source: string): readonly FrontmatterField[] | undefined {
  const parsed = parseDocument(source)
  if (parsed.errors.length > 0) return undefined
  if (parsed.contents === null) return []
  if (!isMap(parsed.contents)) return undefined
  return parsed.contents.items.map(({ key, value }) => ({
    key: nodeText(source, key),
    value: nodeText(source, value),
    block: isNode(value) && !isScalar(value),
  }))
}
