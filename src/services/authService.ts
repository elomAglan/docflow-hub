// src/services/authService.ts

interface LoginData {
  email: string;
  password: string;
}

export type UserRole = 'super_admin' | 'admin' | 'user';

export interface User {
  id: string;
  name?: string;
  email: string;
  role: UserRole;
  companyId: string | null;
}

interface LoginResponse {
  token: string;
  user: User;
}

const API_URL = "http://localhost:3000";

export const authService = {
  // 🔹 Login
  login: async (data: LoginData): Promise<LoginResponse> => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.message || "Erreur de connexion");
    }

    const token: string = result.access_token || result.token;
    const user: User = result.user;

    if (!token) throw new Error("Token manquant dans la réponse du serveur");
    if (!user || !user.id || !user.role) throw new Error("Informations utilisateur manquantes ou invalides");

    // 🔹 Stocke le token et l'utilisateur dans localStorage
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("role", user.role); // <-- stocke aussi le rôle pour le sidebar

    return { token, user };
  },

  // 🔹 Logout
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
  },

  // 🔹 Récupérer le token
  getToken: (): string | null => localStorage.getItem("token"),

  // 🔹 Récupérer l'utilisateur
  getUser: (): User | null => {
    const user = localStorage.getItem("user");
    if (!user) return null;
    try {
      return JSON.parse(user) as User;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  },

  // 🔹 Récupérer le rôle
  getRole: (): UserRole | null => {
    const role = localStorage.getItem("role");
    if (!role) return null;
    if (role === 'super_admin' || role === 'admin' || role === 'user') return role;
    return null;
  },

  // 🔹 Vérifie si connecté
  isLoggedIn: (): boolean => !!localStorage.getItem("token"),
};