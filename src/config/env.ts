/**
 * Configuration publique de l'application (variables VITE_*).
 * Ces valeurs sont intégrées au bundle : n'y mettez jamais de secret.
 */

const DEV_API_URL = "http://localhost:3000";

/**
 * URL de l'API DocFlow (Docflow_Backend), sans « / » final.
 * - Définie par VITE_API_URL ;
 * - en développement, à défaut : http://localhost:3000 ;
 * - en production, à défaut : même origine que le site (API servie derrière le même domaine).
 */
export const API_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? DEV_API_URL : "")
).replace(/\/+$/, "");

if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
  console.warn("[DocFlow] VITE_API_URL n'est pas défini : l'API est appelée sur le même domaine que le site.");
}
