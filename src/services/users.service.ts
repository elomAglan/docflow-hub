import { authService } from './authService';

// ⚠️ Correspond aux valeurs exactes de ton enum PostgreSQL
export type UserRole = 'super_admin' | 'admin' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyId?: string;
  companyName?: string;
  createdAt: string;
}

const API_URL = 'http://localhost:3000';

export const usersService = {
  // 🔹 Récupérer les utilisateurs d'une entreprise
  getUsersByCompany: async (companyId: string): Promise<User[]> => {
    const token = authService.getToken();
    if (!token) throw new Error('Token d’authentification manquant');

    const res = await fetch(`${API_URL}/users/company/${companyId}`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la récupération des utilisateurs');
    }

    return res.json();
  },

  // 🔹 Créer un utilisateur
  createUser: async (data: { name: string; email: string; password?: string; role: UserRole; companyId?: string }): Promise<User> => {
    const token = authService.getToken();
    if (!token) throw new Error('Token d’authentification manquant');

    // Générer un mot de passe si non fourni
    const payload = {
      ...data,
      password: data.password || Math.random().toString(36).slice(-8), // mot de passe aléatoire 8 caractères
    };

    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la création de l’utilisateur');
    }

    const createdUser = await res.json();

    // ⚠️ Pour l’instant on laisse l’envoi par email désactivé
    // console.log(`Mot de passe généré pour ${createdUser.email}: ${payload.password}`);

    return createdUser;
  },

  // 🔹 Mettre à jour un utilisateur
  updateUser: async (
    id: string,
    data: { name?: string; email?: string; role?: UserRole; password?: string; companyId?: string }
  ): Promise<User> => {
    const token = authService.getToken();
    if (!token) throw new Error('Token d’authentification manquant');

    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la mise à jour de l’utilisateur');
    }

    return res.json();
  },

  // 🔹 Supprimer un utilisateur
  deleteUser: async (id: string) => {
    const token = authService.getToken();
    if (!token) throw new Error('Token d’authentification manquant');

    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la suppression de l’utilisateur');
    }

    return res.json();
  },

  // 🔹 Changer le mot de passe de l’utilisateur connecté
  changePassword: async (currentPassword: string, newPassword: string) => {
    const token = authService.getToken();
    if (!token) throw new Error('Token d’authentification manquant');

    const res = await fetch(`${API_URL}/users/me/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors du changement de mot de passe');
    }

    return res.json();
  },
};
