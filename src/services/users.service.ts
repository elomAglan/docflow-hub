import { authService } from './authService';

// 🔹 Type des permissions
export type Permission = 'read' | 'write' | 'delete' | 'manage_users' | 'manage_roles';

// 🔹 Interface pour le Rôle
export interface Role {
  id: number;
  name: string; 
  description: string | null;
  permissions: Permission[];
  userCount?: number;
}

// 🔹 Interface Utilisateur (Format de réponse du Backend)
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role; 
  company?: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
  isActive: boolean;
  /**
   * ✅ AJOUTÉ : État de l'accès à l'espace privé
   */
  hasPrivateSpaceAccess: boolean; 
}

// 🔹 Payloads (Données envoyées au serveur)
export interface CreateUserPayload {
  name: string;
  email: string;
  password?: string;
  roleId: number; 
  companyId?: string;
  // Optionnel à la création
  hasPrivateSpaceAccess?: boolean;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  roleId?: number;
  companyId?: string;
  isActive?: boolean;
  /**
   * ✅ AJOUTÉ : Pour permettre à l'admin d'activer/bloquer l'accès
   */
  hasPrivateSpaceAccess?: boolean;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Configuration des headers
const getAuthHeaders = () => {
  const token = authService.getToken();
  if (!token) throw new Error('Session expirée ou token manquant');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

export const usersService = {
  // 🔹 Récupérer mon profil
  getMe: async (): Promise<User> => {
    const res = await fetch(`${API_URL}/users/me`, {
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Impossible de récupérer votre profil');
    }
    return res.json();
  },

  // 🔹 Récupérer les utilisateurs d'une entreprise
  getUsersByCompany: async (companyId: string): Promise<User[]> => {
    const res = await fetch(`${API_URL}/users/company/${companyId}`, {
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la récupération des utilisateurs');
    }
    return res.json();
  },

  // 🔹 Créer un utilisateur
  createUser: async (data: CreateUserPayload): Promise<User> => {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la création');
    }
    return res.json();
  },

  /**
   * 🔹 Mettre à jour un utilisateur (Admin ou Soi-même)
   * Permet désormais de modifier 'isActive' et 'hasPrivateSpaceAccess'
   */
  updateUser: async (id: string, data: UpdateUserPayload): Promise<User> => {
    const endpoint = id === 'me' ? `${API_URL}/users/me` : `${API_URL}/users/${id}`;
    
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la mise à jour');
    }
    return res.json();
  },

  // 🔹 Supprimer un utilisateur
  deleteUser: async (id: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const error: any = new Error(err.message || 'Erreur lors de la suppression');
      error.status = res.status; 
      throw error;
    }
    return res.json();
  },

  // 🔹 Changer son propre mot de passe
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/me/password`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur de changement de mot de passe');
    }
    return res.json();
  },
};