import axios, { AxiosError, type AxiosResponse } from "axios";
import { API_URL } from "@/config/env";
import { clearSession, getToken } from "./session";

/** Erreur HTTP normalisée : `message` contient le message lisible renvoyé par l'API. */
export type ApiError = AxiosError<{ message?: string | string[] }> & { status?: number };

export const LOGIN_PATH = "/login";

/** Client HTTP unique de l'application : URL de base, jeton, erreurs et session expirée. */
export const api = axios.create({
  baseURL: API_URL,
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: ApiError) => {
    const status = error.response?.status;
    error.status = status;
    error.message = extractMessage(error);

    // Session expirée : on la ferme et on renvoie vers la connexion
    // (sauf pour la requête de connexion elle-même, dont le 401 = mauvais identifiants).
    const isLoginRequest = error.config?.url?.includes("/auth/login");
    if (status === 401 && !isLoginRequest) {
      clearSession();
      redirectToLogin();
    }
    return Promise.reject(error);
  },
);

function extractMessage(error: ApiError): string {
  const data = error.response?.data;
  const message = data && typeof data === "object" ? data.message : undefined;
  if (Array.isArray(message) && message.length) return message.join(", ");
  if (typeof message === "string" && message) return message;
  if (error.code === "ECONNABORTED") return "Le serveur met trop de temps à répondre.";
  if (!error.response) return "Impossible de joindre le serveur. Vérifiez votre connexion.";
  return `Erreur serveur (${error.response.status})`;
}

function redirectToLogin(): void {
  if (typeof window === "undefined" || window.location.pathname === LOGIN_PATH) return;
  window.location.assign(`${LOGIN_PATH}?expired=1`);
}

/** Renvoie directement le corps de la réponse. */
export const unwrap = <T>(response: AxiosResponse<T>): T => response.data;

/** Message lisible pour n'importe quelle erreur (API, réseau, validation locale). */
export function getErrorMessage(error: unknown, fallback = "Une erreur est survenue"): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
}

/** URL absolue vers une ressource de l'API (images, fichiers). */
export function apiUrl(path: string): string {
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Nom de fichier indiqué par l'en-tête Content-Disposition, sinon `fallback`. */
export function filenameFromDisposition(header: string | null | undefined, fallback: string): string {
  if (!header) return fallback;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1].trim());
    } catch {
      /* encodage invalide : on tente le format simple */
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1].trim() : fallback;
}

/** Déclenche le téléchargement d'un Blob dans le navigateur. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** URL de l'avatar d'un utilisateur (le paramètre de cache « ?v=… » éventuel est retiré). */
export function avatarSrc(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null;
  const file = avatarUrl.split("?")[0];
  return file ? apiUrl(`/users/profile/avatar/${encodeURIComponent(file)}`) : null;
}
