/** Leading YAML frontmatter, citation-source discovery, and small text helpers. */
import { parse as parseYaml } from 'yaml'

export interface FrontmatterSplit {
  source: string
  body: string
}

// Only an opening `---` on the first line (after an optional BOM) counts; the block ends at the
// first closing `---` or `...` line, and `??` lets an empty block close on the next line.
const FRONTMATTER = /^\uFEFF?---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)??(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/u

/**
 * Split a leading YAML frontmatter block from Markdown text without parsing its YAML.
 * @param text - Markdown source; an unterminated block is not frontmatter.
 * @returns frontmatter source and the remaining body, or undefined when the text has none.
 */
export function splitFrontmatter(text: string): FrontmatterSplit | undefined {
  const match = FRONTMATTER.exec(text)
  if (match === null) return undefined
  return { source: match[1] ?? '', body: text.slice(match[0].length) }
}

/**
 * Parse the YAML frontmatter into a plain mapping, or undefined when it is
 * empty, invalid, or not a mapping. The source is never modified.
 */
export function parseFrontmatterObject(source: string): Record<string, unknown> | undefined {
  if (source.trim() === '') return {}
  try {
    const value: unknown = parseYaml(source)
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>
    }
  } catch {
    // Invalid YAML: the caller shows the block verbatim.
  }
  return undefined
}

/** Matches a common reference heading in Chinese or English. */
const REFERENCE_HEADING = /^\s{0,3}#{1,6}\s+(?:引用|参考|参考资料|references?|sources?|citations?)\s*#*\s*$/iu

/** Walk lines and return the source offset just after the last reference heading outside fences. */
function referenceSectionStart(text: string): number | null {
  const lines = text.split('\n')
  let fence: string | null = null
  let offset = 0
  let found: number | null = null
  for (const line of lines) {
    const marker = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (marker !== null) {
      if (fence === null) {
        fence = marker[1]
        offset += line.length + 1
        continue
      }
      if (marker[1][0] === fence[0] && marker[1].length >= fence.length && marker[2].trim() === '') {
        fence = null
        offset += line.length + 1
        continue
      }
    }
    if (fence === null && REFERENCE_HEADING.test(line)) {
      found = offset + line.length + 1
    }
    offset += line.length + 1
  }
  return found
}

const HTTP_URL = /^https?:\/\//iu

/** Split a frontmatter text value into URLs, one per line or a comma-separated list. */
function urlsFromText(text: string): string[] {
  const urls: string[] = []
  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.trim()
    if (line === '') continue
    const pieces = line.split(',').map(part => part.trim()).filter(part => part !== '')
    if (HTTP_URL.test(line)) {
      // A comma may belong to one URL path; split only when every piece is a URL.
      const parts = pieces.length > 1 && pieces.every(piece => HTTP_URL.test(piece))
        ? pieces
        : [line]
      urls.push(...parts)
    } else {
      urls.push(...pieces.filter(piece => HTTP_URL.test(piece)))
    }
  }
  return urls
}

function urlFromValue(value: unknown): string[] {
  if (typeof value === 'string') {
    const text = value.trim()
    if (text === '') return []
    // A block scalar may hold one URL per line; a plain string may use commas.
    return urlsFromText(text)
  }
  if (Array.isArray(value)) return value.flatMap(urlFromValue)
  if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>
    if (typeof object.url === 'string') return urlFromValue(object.url)
    if (typeof object.href === 'string') return urlFromValue(object.href)
    // A numeric-keyed mapping is the citation index map.
    return Object.keys(object)
      .sort((left, right) => Number(left) - Number(right))
      .flatMap(key => urlFromValue(object[key]))
  }
  return []
}

/**
 * Discover citation sources in index order.
 *
 * Frontmatter `citations` / `sources` / `references` wins; otherwise the last
 * reference section's numbered or bulleted links are used. A missing source is
 * reported to the user when a citation is activated, never silently guessed.
 */
export function extractCitationSources(text: string, split: FrontmatterSplit | undefined): string[] {
  const mapping = split === undefined ? undefined : parseFrontmatterObject(split.source)
  if (mapping !== undefined) {
    for (const key of ['citations', 'sources', 'references', 'citation']) {
      if (key in mapping) {
        const list = urlFromValue(mapping[key])
        if (list.length > 0) return list
      }
    }
  }

  const sectionStart = referenceSectionStart(text)
  if (sectionStart === null) return []
  const tail = text.slice(sectionStart)
  const list: string[] = []
  for (const line of tail.split(/\r?\n/u)) {
    if (!/^\s*(?:\d+[.)]|[-*+])\s+/u.test(line)) continue
    const link = /\[[^\]\n]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/u.exec(line)
    const raw = link?.[1] ?? /https?:\/\/[^\s)>\]]+/u.exec(line)?.[0]
    if (raw !== undefined && HTTP_URL.test(raw)) list.push(raw)
  }
  return list
}
