/**
 * Catches a failed DSH renderer render (for example a host API change) and
 * shows the markstream-vue fallback instead of letting the slot entry blank.
 */
import * as React from 'react'

type Props = {
  fallback: React.ReactNode
  children: React.ReactNode
}

type State = { failed: boolean }

export class EngineErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown): void {
    console.error('[dsh-markdown-enhanced-preview] DSH renderer failed', error)
  }

  render(): React.ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
