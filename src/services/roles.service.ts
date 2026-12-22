import { api, unwrap } from '@/lib/api';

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

export const rolesService = {
  getRoles: (): Promise<Role[]> => api.get<Role[]>('/roles').then(unwrap),

  getAllRoles: (): Promise<Role[]> => rolesService.getRoles(),

  createRole: (data: CreateRoleDto): Promise<Role> => api.post<Role>('/roles', data).then(unwrap),

  updateRole: (roleId: string | number, data: UpdateRoleDto): Promise<Role> =>
    api.patch<Role>(`/roles/${roleId}`, data).then(unwrap),

  deleteRole: async (roleId: string | number): Promise<void> => {
    await api.delete(`/roles/${roleId}`);
  },
};
