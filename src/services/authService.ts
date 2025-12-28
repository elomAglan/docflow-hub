// src/services/authService.ts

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
  role: Role; // Objet complet provenant de la relation TypeORM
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

const API_URL = "http://localhost:3000";

export const authService = {
  // 🔹 Connexion
  login: async (data: LoginData): Promise<LoginResponse> => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.message || "Identifiants invalides");
    }

    const { access_token, user } = result;

    if (!access_token) throw new Error("Erreur serveur : Token manquant");
    if (!user || !user.role) throw new Error("Données utilisateur ou rôle manquants");

    // 💾 Stockage de l'objet User (qui contient l'objet Role)
    localStorage.setItem("token", access_token);
    localStorage.setItem("user", JSON.stringify(user));

    return { access_token, user };
  },

  // 🔹 Déconnexion
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  },

  getToken: (): string | null => localStorage.getItem("token"),

  // 🔹 Récupérer l'utilisateur stocké
  getUser: (): User | null => {
    const userJson = localStorage.getItem("user");
    if (!userJson) return null;
    try {
      return JSON.parse(userJson) as User;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  },

  // 🔹 Récupérer le nom du rôle (toujours en MAJUSCULE pour cohérence)
  getRoleName: (): string | null => {
    const user = authService.getUser();
    return user?.role?.name?.toUpperCase() || null;
  },

  // 🔹 Vérifications simplifiées de rôle
  isSuperAdmin: (): boolean => authService.getRoleName() === 'SUPER_ADMIN',

  isAdmin: (): boolean => {
    const role = authService.getRoleName();
    return role === 'ADMIN' || role === 'SUPER_ADMIN';
  },

  // 🔹 Vérifier une permission spécifique
  hasPermission: (permission: Permission): boolean => {
    const user = authService.getUser();
    if (!user || !user.role || !user.role.permissions) return false;

    // Le Super Admin a toutes les permissions par défaut
    if (user.role.name?.toUpperCase() === 'SUPER_ADMIN') return true;

    return user.role.permissions.includes(permission);
  },

  // 🔹 Vérifier si connecté
  isLoggedIn: (): boolean => !!authService.getToken(),

  // 🔹 Helper pour les futurs appels API
  getAuthHeaders: () => {
    const token = authService.getToken();
    return {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    };
  },

  // 🔹 Vérifier si l'utilisateur a un rôle parmi une liste
  hasRole: (roles: string[]): boolean => {
    const role = authService.getRoleName();
    if (!role) return false;
    return roles.map(r => r.toUpperCase()).includes(role);
  }
};
