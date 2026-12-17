/**
 * Global base-renderer preference.
 *
 * `dsh` is the default: the preview follows the host's MarkdownText renderer
 * and adds enhancements around it. `markstream` switches the document body to
 * the bundled markstream-vue renderer. The preference is shared by every open
 * Markdown preview and persisted in localStorage.
 */
import * as React from 'react'

export type EngineId = 'dsh' | 'markstream'

const STORAGE_KEY = 'dsh-markdown-enhanced-preview:engine'

function read(): EngineId {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'markstream' ? 'markstream' : 'dsh'
  } catch {
    return 'dsh'
  }
}

let current: EngineId = read()
const listeners = new Set<() => void>()

export function getEngine(): EngineId {
  return current
}

export function subscribeEngine(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setEngine(next: EngineId): void {
  if (next === current) return
  current = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Storage may be unavailable; the in-memory choice still applies.
  }
  for (const listener of listeners) listener()
}

export function engineLabelKey(engine: EngineId): string {
  return engine === 'dsh' ? 'engine.dsh' : 'engine.markstream'
}

/** React binding for components that read or change the preference. */
export function useEngine(): EngineId {
  return React.useSyncExternalStore(subscribeEngine, getEngine, getEngine)
}
