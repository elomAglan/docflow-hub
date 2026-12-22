import { api, getErrorMessage } from '@/lib/api';
import { User } from './users.service'; 

/* =====================================================
    TYPES
===================================================== */

export interface Department {
  id: string;
  name: string;
  description?: string;
  companyId: string;
  manager?: User | null;
  createdAt: string;
}

export interface CreateDepartmentDto {
  name: string;
  description?: string;
  companyId: string; 
}

export interface UpdateDepartmentDto {
  name?: string;
  description?: string;
}

/* =====================================================
    SERVICE
===================================================== */

export const DepartmentService = {
  // 1. Récupérer tous les départements
  async getAll(): Promise<Department[]> {
    try {
      const res = await api.get<Department[]>('/departments');
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'getAll');
    }
  },

  // 2. Récupérer un seul département
  async getOne(id: string): Promise<Department> {
    try {
      const res = await api.get<Department>(`/departments/${id}`);
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'getOne');
    }
  },

  // 3. Récupérer les membres d'un département
  async getDepartmentUsers(id: string): Promise<User[]> {
    try {
      const res = await api.get<User[]>(`/departments/${id}/users`);
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'getDepartmentUsers');
    }
  },

  // 4. AJOUTER un utilisateur à un département (Nouveau !)
  async addUserToDepartment(departmentId: string, userId: string): Promise<User> {
    try {
      const res = await api.patch<User>(`/departments/${departmentId}/users/${userId}`);
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'addUserToDepartment');
    }
  },

  // 5. RETIRER un utilisateur de son département
  async removeUserFromDepartment(userId: string): Promise<User> {
    try {
      const res = await api.patch<User>(`/departments/users/${userId}/remove-department`);
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'removeUserFromDepartment');
    }
  },

  // 6. Assigner ou ENLEVER un manager
  async assignManager(departmentId: string, userId: string | null): Promise<Department> {
    try {
      const targetUserId = !userId || userId === "" ? "null" : userId;
      const res = await api.patch<Department>(
        `/departments/${departmentId}/manager/${targetUserId}`
      );
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'assignManager');
    }
  },

  // 7. Créer un département
  async create(dto: CreateDepartmentDto): Promise<Department> {
    try {
      const res = await api.post<Department>('/departments', dto);
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'create');
    }
  },

  // 8. Mettre à jour (Nom, Description)
  async update(id: string, dto: UpdateDepartmentDto): Promise<Department> {
    try {
      const res = await api.patch<Department>(`/departments/${id}`, dto);
      return res.data;
    } catch (err) {
      throw this.handleError(err, 'update');
    }
  },

  // 9. Supprimer le département
  async remove(id: string): Promise<void> {
    try {
      await api.delete(`/departments/${id}`);
    } catch (err) {
      throw this.handleError(err, 'remove');
    }
  },

  /* --- Gestion des erreurs --- */
  /** Le message de l'API est déjà extrait par le client `api`. */
  handleError(err: unknown, method: string) {
    const message = getErrorMessage(err, 'Erreur inconnue');
    if (import.meta.env.DEV) console.error(`DepartmentService.${method} :`, message);
    return new Error(message);
  }
};