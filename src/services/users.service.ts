import { authService } from './authService';

// 🔹 Type des permissions (pour correspondre au Backend)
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
  isActive?: boolean; // ✅ AJOUTÉ : Pour savoir si l'utilisateur est actif ou non
}

// 🔹 Payloads (Données envoyées au serveur)
export interface CreateUserPayload {
  name: string;
  email: string;
  password?: string;
  roleId: number; 
  companyId?: string;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  roleId?: number;
  companyId?: string;
  isActive?: boolean; // ✅ AJOUTÉ : Pour pouvoir désactiver/réactiver un compte
}

const API_URL = 'http://localhost:3000';

// Centralisation de la configuration des headers pour éviter la répétition
const getAuthHeaders = () => {
  const token = authService.getToken();
  if (!token) throw new Error('Session expirée ou token manquant');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

export const usersService = {
  // 🔹 Récupérer mon profil (celui de l'utilisateur connecté)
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

  // 🔹 Mettre à jour un utilisateur (Admin ou Soi-même)
  // Gère maintenant aussi le changement de statut (isActive)
  updateUser: async (id: string, data: UpdateUserPayload): Promise<User> => {
    // Si on met à jour "soi-même", le backend utilise souvent /users/me
    // mais votre contrôleur accepte aussi /users/:id. On utilise l'ID pour la polyvalence.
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
      // On propage l'erreur avec le statut pour pouvoir la gérer dans le composant React
      // (ex: détecter l'erreur 409 Conflict si des documents existent)
      const error: any = new Error(err.message || 'Erreur lors de la suppression');
      error.status = res.status; 
      throw error;
    }
    return res.json();
  },

  // 🔹 Changer son propre mot de passe (Correction de l'endpoint)
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/me/password`, { // ✅ Match avec le @Patch('me/password') du contrôleur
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