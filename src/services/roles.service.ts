import { authService } from './authService';

// 🔹 Types de permissions
export type Permission = 'upload' | 'delete' | 'view' | 'download';

// 🔹 Interface du Rôle (Réception)
export interface Role {
  id: string | number;
  name: string;
  description: string | null;
  userCount: number;
  permissions: Permission[];
}

// 🔹 DTO Création (Envoi)
export interface CreateRoleDto {
  name: string;
  description: string;
  permissions: Permission[];
}

// 🔹 DTO Mise à jour (Envoi - Champs optionnels pour la flexibilité)
export interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissions?: Permission[];
}

const API_URL = 'http://localhost:3000';

// Helper pour les headers d'authentification
const getAuthHeaders = () => {
  const token = authService.getToken();
  if (!token) throw new Error('Session expirée ou token manquant');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

export const rolesService = {
  // Récupérer les rôles
  getRoles: async (): Promise<Role[]> => {
    const res = await fetch(`${API_URL}/roles`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la récupération des rôles');
    }

    return res.json();
  },

  // Alias pour compatibilité si utilisé ailleurs
  getAllRoles: async (): Promise<Role[]> => {
    return rolesService.getRoles();
  },

  // Créer un rôle
  createRole: async (data: CreateRoleDto): Promise<Role> => {
    const res = await fetch(`${API_URL}/roles`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la création du rôle');
    }

    return res.json();
  },

  // 🔹 C'est ici la correction principale : updateRole au lieu de updatePermissions
  updateRole: async (roleId: string | number, data: UpdateRoleDto): Promise<Role> => {
    const res = await fetch(`${API_URL}/roles/${roleId}`, {
      method: 'PUT', // Utiliser PUT pour une mise à jour globale (Nom + Desc + Perms)
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la mise à jour du rôle');
    }

    return res.json();
  },

  // Supprimer un rôle
  deleteRole: async (roleId: string | number): Promise<void> => {
    const res = await fetch(`${API_URL}/roles/${roleId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la suppression du rôle');
    }
  }
};