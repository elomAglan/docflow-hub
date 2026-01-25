import { authService } from './authService';

// 🔹 Type des permissions (Aligné sur le backend : upload, view, delete, download)
export type Permission = 'upload' | 'view' | 'delete' | 'download' | 'manage_users' | 'manage_roles';

// 🔹 Interface pour le Département
export interface Department {
  id: string;
  name: string;
}

// 🔹 Interface pour le Rôle
export interface Role {
  id: number;
  name: string; 
  description: string | null;
  permissions: Permission[];
  userCount?: number;
}

// 🔹 Interface Utilisateur
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role; 
  company?: {
    id: string;
    name: string;
  } | null;
  department?: Department | null; // ✅ AJOUTÉ
  createdAt: string;
  isActive: boolean;
  hasPrivateSpaceAccess: boolean; 
}

// 🔹 Payloads
export interface CreateUserPayload {
  name: string;
  email: string;
  password?: string;
  roleId: number; 
  companyId?: string;
  departmentId?: string; // ✅ AJOUTÉ
  isActive?: boolean;
  hasPrivateSpaceAccess?: boolean;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  roleId?: number;
  departmentId?: string; // ✅ AJOUTÉ
  isActive?: boolean;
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

/**
 * Helper pour gérer les réponses API
 */
async function handleResponse(res: Response) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error: any = new Error(err.message || 'Une erreur est survenue');
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export const usersService = {
  // 🔹 Récupérer mon profil
  getMe: async (): Promise<User> => {
    const res = await fetch(`${API_URL}/users/me`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // 🔹 Récupérer les utilisateurs d'une entreprise
  getUsersByCompany: async (companyId: string): Promise<User[]> => {
    const res = await fetch(`${API_URL}/users/company/${companyId}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // 🔹 Créer un utilisateur
  createUser: async (data: CreateUserPayload): Promise<User> => {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  // 🔹 Mettre à jour un utilisateur
  updateUser: async (id: string, data: UpdateUserPayload): Promise<User> => {
    const endpoint = id === 'me' ? `${API_URL}/users/me` : `${API_URL}/users/${id}`;
    
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  // 🔹 Supprimer un utilisateur
  deleteUser: async (id: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // 🔹 Changer son propre mot de passe
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/me/password`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ current: currentPassword, next: newPassword }), // Vérifiez si votre backend attend 'current/next' ou 'currentPassword/newPassword'
    });
    return handleResponse(res);
  },
};