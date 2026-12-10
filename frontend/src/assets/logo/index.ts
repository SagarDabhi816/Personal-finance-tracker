/**
 * Centralized Logo Assets Exporter
 * Single point of access for vector logo assets.
 */

import logoFullUrl from "./Finflow.jpg";
import logoIconUrl from "./Finflow.jpg";

export const LOGO_ASSETS = {
  FULL: logoFullUrl || "/Finflow.jpg",
  ICON: logoIconUrl || "/Finflow.jpg",
} as const;

export default LOGO_ASSETS;
