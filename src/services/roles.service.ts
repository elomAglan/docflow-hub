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

// 🔹 DTO Mise à jour (Envoi - Champs optionnels)
export interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissions?: Permission[];
}

// Utilisation de la variable d'environnement ou fallback sur localhost
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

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

  // Alias pour compatibilité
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

  // 🔹 CORRECTION MAJEURE ICI : Utilisation de PATCH au lieu de PUT
  updateRole: async (roleId: string | number, data: UpdateRoleDto): Promise<Role> => {
    const res = await fetch(`${API_URL}/roles/${roleId}`, {
      method: 'PATCH', // ✅ PATCH correspond à votre contrôleur NestJS @Patch(':id')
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