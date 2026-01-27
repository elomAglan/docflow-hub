import { authService } from './authService';

// 🔹 Types des permissions
export type Permission =
  | 'upload'
  | 'view'
  | 'delete'
  | 'download'
  | 'manage_users'
  | 'manage_roles';

// 🔹 Interface Département
export interface Department {
  id: string;
  name: string;
}

// 🔹 Interface Rôle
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
  department?: Department | null;
  createdAt: string;
  isActive: boolean;
  hasPrivateSpaceAccess: boolean;
}

// 🔹 Payload Création Utilisateur
export interface CreateUserPayload {
  name: string;
  email: string;
  password?: string;
  roleId: number;
  companyId?: string;
  departmentId?: string;
  isActive?: boolean;
  hasPrivateSpaceAccess?: boolean;
}

// 🔹 Payload Mise à jour Utilisateur
export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  roleId?: number;
  departmentId?: string;
  isActive?: boolean;
  hasPrivateSpaceAccess?: boolean;
}

// 🔹 URL API
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// 🔹 Headers avec token
const getAuthHeaders = () => {
  const token = authService.getToken();
  if (!token) throw new Error('Session expirée ou token manquant');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
};

// 🔹 Gestion réponse API
async function handleResponse(res: Response) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error: any = new Error(err.message || 'Une erreur est survenue');
    error.status = res.status;
    throw error;
  }
  return res.json();
}

// 🔹 usersService
export const usersService = {
  // Mon profil
  getMe: async (): Promise<User> => {
    const res = await fetch(`${API_URL}/users/me`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // 🔹 Tous les utilisateurs d'une entreprise (optionnel : filtrer par departmentId)
  getAllUsersByCompany: async (departmentId?: string): Promise<User[]> => {
    const url = departmentId
      ? `${API_URL}/users/company?departmentId=${departmentId}`
      : `${API_URL}/users/company`;

    const res = await fetch(url, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // 🔹 Utilisateurs d'une entreprise (ancienne méthode)
  getUsersByCompany: async (departmentId?: string): Promise<User[]> => {
    const url = departmentId 
      ? `${API_URL}/users/company?departmentId=${departmentId}`
      : `${API_URL}/users/company`;

    const res = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  // 🔹 ALTERNATIVE
  getUsersByCompanyAlt: async (departmentId?: string): Promise<User[]> => {
    const url = departmentId 
      ? `${API_URL}/users/company/${departmentId}`
      : `${API_URL}/users/company`;

    const res = await fetch(url, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  // Créer un utilisateur
  createUser: async (data: CreateUserPayload): Promise<User> => {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  // Mettre à jour un utilisateur
  updateUser: async (id: string, data: UpdateUserPayload): Promise<User> => {
    const endpoint = id === 'me' ? `${API_URL}/users/me` : `${API_URL}/users/${id}`;
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  // Supprimer un utilisateur
  deleteUser: async (id: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // Changer son mot de passe
  changePassword: async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/me/password`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return handleResponse(res);
  },
};
