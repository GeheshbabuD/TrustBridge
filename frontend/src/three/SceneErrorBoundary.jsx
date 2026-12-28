import { Component } from 'react'

/**
 * Keeps a failing 3D scene from breaking the page. Catches errors from the scene tree (WebGL
 * context creation, shader compilation, a lazily loaded scene chunk that fails to download) and
 * renders `fallback` instead.
 *
 *   <SceneErrorBoundary fallback={<StaticIllustration />} onError={reportToMonitoring}>
 *     <Suspense fallback={null}><LazyScene /></Suspense>
 *   </SceneErrorBoundary>
 */
export class SceneErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) console.warn('3D scene failed and was replaced by its fallback.', error)
    this.props.onError?.(error, info)
  }

  render() {
    return this.state.hasError ? (this.props.fallback ?? null) : this.props.children
  }
}
