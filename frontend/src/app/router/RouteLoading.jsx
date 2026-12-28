/**
 * Shown by React Router while a lazily loaded route's code downloads on a direct page load.
 * A plain canvas-coloured screen avoids a white flash; client-side navigations keep the current
 * page on screen instead (see the progress bar in PublicLayout).
 */
export function RouteLoading() {
  return <div aria-busy="true" className="min-h-svh bg-canvas" />
}
