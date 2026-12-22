import { getStoredUser } from "./session";

export const ROLE = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  USER: "USER",
} as const;

export type RoleName = (typeof ROLE)[keyof typeof ROLE];

/** Groupes de rôles utilisés par les routes et le menu. */
export const ROLE_GROUPS = {
  SUPER_ADMIN: [ROLE.SUPER_ADMIN],
  FULL_ADMIN: [ROLE.ADMIN, ROLE.SUPER_ADMIN],
  ADMIN_MANAGER: [ROLE.ADMIN, ROLE.MANAGER, ROLE.SUPER_ADMIN],
  ALL_STAFF: [ROLE.ADMIN, ROLE.MANAGER, ROLE.USER, ROLE.SUPER_ADMIN],
} satisfies Record<string, readonly string[]>;

/**
 * Normalise un rôle venant de l'API (chaîne ou objet `{ name }`) :
 * « super admin », « SuperAdmin », « SUPERADMIN » → « SUPER_ADMIN ».
 */
export function normalizeRole(raw: unknown): string {
  const name =
    typeof raw === "string"
      ? raw
      : raw && typeof raw === "object" && "name" in raw
        ? String((raw as { name: unknown }).name ?? "")
        : "";
  const role = name.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return role === "SUPERADMIN" ? ROLE.SUPER_ADMIN : role;
}

/** Rôle de l'utilisateur connecté (chaîne vide si déconnecté). */
export function getCurrentRole(): string {
  return normalizeRole(getStoredUser()?.role);
}

export function hasAnyRole(role: string, allowed: readonly string[]): boolean {
  const normalized = normalizeRole(role);
  return Boolean(normalized) && allowed.map(normalizeRole).includes(normalized);
}

export const isSuperAdminRole = (role: string): boolean => normalizeRole(role) === ROLE.SUPER_ADMIN;
