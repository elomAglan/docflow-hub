import type { User } from "@/services/authService";

/** Clés de stockage de la session (localStorage). */
export const TOKEN_KEY = "token";
export const USER_KEY = "user";
/** Ancien nom du jeton, encore présent chez certains utilisateurs : lu puis migré. */
const LEGACY_TOKEN_KEY = "access_token";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // stockage bloqué (navigation privée, cookies désactivés…)
  }
}

export function getToken(): string | null {
  const store = storage();
  if (!store) return null;
  const token = store.getItem(TOKEN_KEY);
  if (token) return token;

  const legacy = store.getItem(LEGACY_TOKEN_KEY);
  if (legacy) {
    store.setItem(TOKEN_KEY, legacy);
    store.removeItem(LEGACY_TOKEN_KEY);
  }
  return legacy;
}

/** Utilisateur connecté, ou `null` si absent ou illisible (la valeur corrompue est supprimée). */
export function getStoredUser(): User | null {
  const store = storage();
  const raw = store?.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const user = JSON.parse(raw) as User | null;
    if (user && typeof user === "object" && "id" in user) return user;
  } catch {
    /* valeur corrompue */
  }
  store?.removeItem(USER_KEY);
  return null;
}

export function setSession(token: string, user: User): void {
  const store = storage();
  store?.setItem(TOKEN_KEY, token);
  store?.setItem(USER_KEY, JSON.stringify(user));
  store?.removeItem(LEGACY_TOKEN_KEY);
}

export function updateStoredUser(patch: Partial<User>): void {
  const current = getStoredUser();
  if (current) storage()?.setItem(USER_KEY, JSON.stringify({ ...current, ...patch }));
}

export function clearSession(): void {
  const store = storage();
  store?.removeItem(TOKEN_KEY);
  store?.removeItem(USER_KEY);
  store?.removeItem(LEGACY_TOKEN_KEY);
}
