/**
 * Frontmatter metadata box shown above the Markdown body.
 *
 * Mirrors the built-in document preview: a leading YAML block becomes a
 * key/value list, while an invalid or non-mapping block stays verbatim. The
 * YAML parser is bundled with the plugin; the source file is never modified.
 */
import * as React from 'react'
import { parseFrontmatterFields } from './frontmatterFields'

export function FrontmatterBox({ source }: { source: string }): React.ReactElement | null {
  const fields = React.useMemo(() => parseFrontmatterFields(source), [source])

  if (source.trim() === '') return null
  if (fields === undefined) {
    return (
      <div className="mep-frontmatter" data-mep-frontmatter>
        <pre className="mep-frontmatter-source">{source}</pre>
      </div>
    )
  }
  if (fields.length === 0) return null
  return (
    <div className="mep-frontmatter" data-mep-frontmatter>
      {fields.map((field, index) => (
        <div className="mep-frontmatter-row" key={index}>
          <span className="mep-frontmatter-key">{field.key}</span>
          <span className={field.block ? 'mep-frontmatter-value mep-frontmatter-block' : 'mep-frontmatter-value'}>
            {field.value}
          </span>
        </div>
      ))}
    </div>
  )
}
