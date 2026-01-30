import { authService } from './authService';

// 🔹 Types de permissions (Ajout de 'update')
export type Permission = 
  | 'upload' 
  | 'delete' 
  | 'view' 
  | 'download' 
  | 'archive' 
  | 'update'; // ✅ Ajouté ici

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
  description?: string;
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
  // 🔹 Récupérer tous les rôles
  getRoles: async (): Promise<Role[]> => {
    const res = await fetch(`${API_URL}/roles`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      // On jette l'erreur avec le message du backend si disponible
      throw new Error(err?.message || 'Erreur lors de la récupération des rôles');
    }

    return res.json();
  },

  // Alias pour compatibilité avec certains composants
  getAllRoles: async (): Promise<Role[]> => {
    return rolesService.getRoles();
  },

  // 🔹 Créer un rôle
  createRole: async (data: CreateRoleDto): Promise<Role> => {
    const res = await fetch(`${API_URL}/roles`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Erreur lors de la création du rôle');
    }

    return res.json();
  },

  // 🔹 Mettre à jour un rôle
  updateRole: async (roleId: string | number, data: UpdateRoleDto): Promise<Role> => {
    const res = await fetch(`${API_URL}/roles/${roleId}`, {
      method: 'PATCH', // ✅ Correspond à @Patch(':id') dans NestJS
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Erreur lors de la mise à jour du rôle');
    }

    return res.json();
  },

  // 🔹 Supprimer un rôle
  deleteRole: async (roleId: string | number): Promise<void> => {
    const res = await fetch(`${API_URL}/roles/${roleId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      // Très important : ici le backend renvoie souvent 403 (système) ou 409 (utilisé)
      throw new Error(err?.message || 'Erreur lors de la suppression du rôle');
    }
  },
};