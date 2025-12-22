// src/services/authService.ts

interface LoginData {
  email: string;
  password: string;
}

interface User {
  id: string;
  email: string;
  role: string;
  companyId: string | null;
}

interface LoginResponse {
  token: string;
  user: User;
}

const API_URL = "http://localhost:3000";

export const authService = {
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

    // Vérification du token avant stockage
    const token = result.access_token || result.token;
    if (!token) {
      throw new Error("Token manquant dans la réponse du serveur");
    }

    // Vérification user optionnelle (sécurité)
    if (!result.user) {
      throw new Error("Informations utilisateur manquantes");
    }

    // Sauvegarde du token et de l'utilisateur
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(result.user));

    return {
      token,
      user: result.user,
    };
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },

  getToken: (): string | null => {
    return localStorage.getItem("token");
  },

  getUser: (): User | null => {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  },

  isLoggedIn: (): boolean => {
    return !!localStorage.getItem("token");
  },
};
