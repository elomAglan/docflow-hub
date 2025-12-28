import { authService } from './authService';

// 🔹 Types de permissions (doivent correspondre exactement au backend)
export type Permission = 'read' | 'write' | 'delete' | 'manage_users' | 'manage_roles';

// 🔹 Interface du Rôle
export interface Role {
  id: string | number;
  name: string;
  description: string | null;
  userCount: number;
  permissions: Permission[];
}

// 🔹 Payloads (Données envoyées au serveur)
export interface CreateRoleDto {
  name: string;
  description: string;
  permissions: Permission[];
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
  /**
   * 🔹 Récupérer tous les rôles
   * Utilisé par Users.tsx et Roles.tsx
   */
  getAllRoles: async (): Promise<Role[]> => {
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

  /**
   * 🔹 Alias pour getAllRoles
   * Évite les erreurs dans Roles.tsx si le fichier utilise encore l'ancien nom
   */
  getRoles: async (): Promise<Role[]> => {
    return rolesService.getAllRoles();
  },

  /**
   * 🔹 Créer un nouveau rôle
   */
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

  /**
   * 🔹 Mettre à jour les permissions d'un rôle
   * Note : On utilise PATCH car c'est une modification partielle
   */
  updatePermissions: async (roleId: string | number, permissions: Permission[]): Promise<Role> => {
    const res = await fetch(`${API_URL}/roles/${roleId}/permissions`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ permissions }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur lors de la mise à jour des permissions');
    }

    return res.json();
  },

  /**
   * 🔹 Supprimer un rôle
   */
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