export function shouldShowRouteLoadingOverlay(
  location: { pathname: string; key: string },
  deferred: { pathname: string; key: string },
): boolean {
  return location.key !== deferred.key;
}
