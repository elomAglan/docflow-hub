import { api, unwrap } from "@/lib/api";
import { clearSession, getStoredUser, getToken, setSession } from "@/lib/session";
// 🔹 Types de permissions synchronisés avec le Backend
export type Permission = 'read' | 'write' | 'delete' | 'manage_users' | 'manage_roles';

export interface Role {
  id: number;
  name: string; // Ex: "SUPER_ADMIN", "ADMIN", "USER"
  description?: string;
  permissions: Permission[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  hasPrivateSpaceAccess?: boolean;
  company: {
    id: string;
    name: string;
  } | null;
}

interface LoginData {
  email: string;
  password: string;
}

interface LoginResponse {
  access_token: string;
  user: User;
}

export const authService = {
  /** Connexion : enregistre le jeton et l'utilisateur (avec son rôle). */
  login: async (data: LoginData): Promise<LoginResponse> => {
    const { access_token, user } = await api.post<LoginResponse>("/auth/login", data).then(unwrap);

    if (!access_token) throw new Error("Réponse du serveur invalide : jeton manquant");
    if (!user?.role) throw new Error("Réponse du serveur invalide : rôle de l'utilisateur manquant");

    setSession(access_token, user);
    return { access_token, user };
  },

  logout: (): void => {
    clearSession();
    window.location.assign("/login");
  },

  getToken,

  getUser: (): User | null => getStoredUser(),

  /** Nom du rôle en majuscules (ex. « SUPER_ADMIN »), ou null. */
  getRoleName: (): string | null => authService.getUser()?.role?.name?.toUpperCase() || null,

  isSuperAdmin: (): boolean => authService.getRoleName() === "SUPER_ADMIN",

  isAdmin: (): boolean => {
    const role = authService.getRoleName();
    return role === "ADMIN" || role === "SUPER_ADMIN";
  },

  /** Le Super Admin possède toutes les permissions. */
  hasPermission: (permission: Permission): boolean => {
    const user = authService.getUser();
    if (!user?.role) return false;
    if (user.role.name?.toUpperCase() === "SUPER_ADMIN") return true;
    return Array.isArray(user.role.permissions) && user.role.permissions.includes(permission);
  },

  isLoggedIn: (): boolean => Boolean(getToken()),

  /** En-têtes pour un appel fetch manuel (préférez le client `api`). */
  getAuthHeaders: (): Record<string, string> => {
    const token = getToken();
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },

  hasRole: (roles: string[]): boolean => {
    const role = authService.getRoleName();
    return Boolean(role) && roles.map((r) => r.toUpperCase()).includes(role as string);
  },
};
