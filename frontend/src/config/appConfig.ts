import BRANDING from "./branding";

export const APP_NAME = import.meta.env.VITE_APP_NAME || BRANDING.APP_NAME;
export const NOTIFICATION_REFRESH_INTERVAL = Number(import.meta.env.VITE_NOTIFICATION_REFRESH_INTERVAL) || 60000;
