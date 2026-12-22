import { api, unwrap } from '@/lib/api';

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
  /** null : retire l'utilisateur de son département. */
  departmentId?: string | null;
  isActive?: boolean;
  hasPrivateSpaceAccess?: boolean;
}

// 🔹 Payload Mise à jour Utilisateur
export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  roleId?: number;
  departmentId?: string | null;
  isActive?: boolean;
  hasPrivateSpaceAccess?: boolean;
}

const companyUsersParams = (departmentId?: string) => (departmentId ? { params: { departmentId } } : {});

export const usersService = {
  getMe: (): Promise<User> => api.get<User>('/users/me').then(unwrap),

  /** Utilisateurs de l'entreprise, éventuellement filtrés par département. */
  getAllUsersByCompany: (departmentId?: string): Promise<User[]> =>
    api.get<User[]>('/users/company', companyUsersParams(departmentId)).then(unwrap),

  /** @deprecated Utiliser getAllUsersByCompany. */
  getUsersByCompany: (departmentId?: string): Promise<User[]> => usersService.getAllUsersByCompany(departmentId),

  /** @deprecated Variante avec le département dans le chemin. */
  getUsersByCompanyAlt: (departmentId?: string): Promise<User[]> =>
    api.get<User[]>(departmentId ? `/users/company/${encodeURIComponent(departmentId)}` : '/users/company').then(unwrap),

  createUser: (data: CreateUserPayload): Promise<User> => api.post<User>('/users', data).then(unwrap),

  updateUser: (id: string, data: UpdateUserPayload): Promise<User> =>
    api.patch<User>(id === 'me' ? '/users/me' : `/users/${id}`, data).then(unwrap),

  deleteUser: (id: string): Promise<{ message: string }> =>
    api.delete<{ message: string }>(`/users/${id}`).then(unwrap),

  changePassword: (currentPassword: string, newPassword: string): Promise<{ message: string }> =>
    api.patch<{ message: string }>('/users/me/password', { currentPassword, newPassword }).then(unwrap),
};
