import "../Loader.css";

/** Theme-aware overlay spinner for in-shell route transitions (Admin only). */
export function RouteLoadingOverlay() {
  return (
    <div
      className="route-loading-overlay"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="loader" />
    </div>
  );
}
