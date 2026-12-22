/** Chemin interne sûr (jamais une URL externe) vers lequel revenir après connexion. */
export function safeRedirectPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value.startsWith("/login") ? fallback : value;
}
