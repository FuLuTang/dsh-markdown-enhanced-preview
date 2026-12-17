/**
 * Renderer-specific toolbar control, registered under this plugin's document
 * renderer id. The owner renders it only while that renderer is selected, so
 * the button never appears for the built-in Markdown viewer.
 */
import * as React from 'react'
import { engineLabelKey, setEngine, useEngine } from './preferences'
import { getPrimitives } from './primitives'
import type { Translator } from './types'

export function DocumentActions({ t }: { t: Translator }): React.ReactElement {
  const engine = useEngine()
  const dshAvailable = getPrimitives() !== null
  const effectiveEngine = engine === 'dsh' && dshAvailable ? 'dsh' : 'markstream'
  const currentLabel = t(engineLabelKey(effectiveEngine))

  if (!dshAvailable) {
    const unavailable = t('engine.unavailable', { current: currentLabel })
    return (
      <button
        type="button"
        className="mep-tool"
        data-mep-engine-toggle
        data-engine={effectiveEngine}
        disabled
        aria-label={unavailable}
        title={unavailable}
      >
        {currentLabel}
      </button>
    )
  }

  const next = effectiveEngine === 'dsh' ? 'markstream' : 'dsh'
  const nextLabel = t(engineLabelKey(next))

  return (
    <button
      type="button"
      className="mep-tool"
      data-mep-engine-toggle
      data-engine={effectiveEngine}
      aria-label={t('engine.switchAria', { current: currentLabel, next: nextLabel })}
      title={t('engine.tooltip', { current: currentLabel, next: nextLabel })}
      onClick={() => setEngine(next)}
    >
      {currentLabel}
    </button>
  )
}
