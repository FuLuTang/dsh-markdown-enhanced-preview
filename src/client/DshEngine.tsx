/**
 * DSH renderer engine.
 *
 * Uses the host's own `MarkdownText` so the result matches the built-in
 * Markdown preview (GFM, KaTeX, code highlighting, security rules). The
 * `MarkdownDelegateProvider` adds only fence delegation: Mermaid and PlantUML
 * become diagrams, while every other fence keeps the host's built-in math/code
 * renderers. A `renderCode` delegate replaces the built-in fence seat for all
 * fenced languages, so the fallback branch must reproduce the built-in rules.
 */
import * as React from 'react'
import { getPrimitives } from './primitives'
import { MermaidBlock } from './MermaidBlock'
import { PlantUmlBlock } from './PlantUmlBlock'
import { markdownImageUrl } from './markdownImageUrl'
import type { Translator } from './types'

type FenceInfo = {
  readonly lang: string
  readonly code: string
  readonly streaming: boolean
  readonly meta?: string
}

export function DshEngine({ text, streaming, dark, absolutePath, t }: {
  text: string
  streaming: boolean
  dark: boolean
  absolutePath: string | undefined
  t: Translator
}): React.ReactElement | null {
  const primitives = getPrimitives()
  if (primitives === null) return null

  const { MarkdownText, MarkdownDelegateProvider, FenceCodeBlock, FenceMathBlock } = primitives as any
  const baseUri = typeof document === 'undefined' ? 'http://localhost/' : document.baseURI

  const pathImages = React.useMemo(
    () => ({ resolve: (value: string) => markdownImageUrl(baseUri, absolutePath, value) }),
    [absolutePath, baseUri],
  )

  const codeLabels = React.useMemo(() => ({
    copyLabel: t('code.copy'),
    copiedLabel: t('code.copied'),
    toolbarLabels: {
      codeLabel: t('code.block'),
      wrapLabel: t('code.wrap'),
      unwrapLabel: t('code.unwrap'),
    },
  }), [t])

  const labels = React.useMemo(() => ({
    code: codeLabels,
    footnotes: t('footnotes'),
  }), [codeLabels, t])

  const renderCode = React.useCallback((fence: FenceInfo) => {
    const { lang, code, streaming: fenceStreaming } = fence
    // Built-in fallback: an unchanged fence seat uses the host's own blocks.
    const sourceBlock = (langName: string): React.ReactNode => (
      <FenceCodeBlock lang={langName} code={code} streaming={fenceStreaming} labels={codeLabels} />
    )

    if (lang === 'mermaid' && !fenceStreaming) {
      return <MermaidBlock code={code} dark={dark} fallback={sourceBlock(lang)} t={t} />
    }
    if ((lang === 'plantuml' || lang === 'puml') && !fenceStreaming) {
      return <PlantUmlBlock code={code} fallback={sourceBlock(lang)} t={t} />
    }
    // A math fence is rendered by the host only once settled; while streaming it
    // stays literal through the code block, matching MarkdownFenceSeat.
    if (lang === 'math' && !fenceStreaming) {
      return <FenceMathBlock code={code} />
    }
    return <FenceCodeBlock lang={lang} code={code} streaming={fenceStreaming} labels={codeLabels} />
  }, [codeLabels, dark, FenceCodeBlock, FenceMathBlock, t])

  return (
    <div className="mep-engine mep-engine-dsh">
      <MarkdownDelegateProvider renderCode={renderCode}>
        <MarkdownText
          text={text}
          streaming={streaming}
          labels={labels}
          pathImages={pathImages}
        />
      </MarkdownDelegateProvider>
    </div>
  )
}
