import axios from 'axios';

/* =====================================================
    TYPES
===================================================== */

export interface Department {
  id: string;
  name: string;
  description?: string;
  companyId: string;   // 🔹 Nouveau
  createdAt: string;
}

export interface CreateDepartmentDto {
  name: string;
  description?: string;
  companyId: string; // 🔹 obligatoire pour créer un département
}

export interface UpdateDepartmentDto {
  name?: string;
  description?: string;
  companyId?: string; // 🔹 optionnel pour mise à jour
}

/* =====================================================
    CONFIG
===================================================== */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/* =====================================================
    SERVICE
===================================================== */

export const DepartmentService = {
  /**
   * Récupère tous les départements
   * Optionnel: filtrer par companyId
   */
  async getAll(companyId?: string): Promise<Department[]> {
    try {
      const url = companyId ? `${API_BASE}/departments?companyId=${companyId}` : `${API_BASE}/departments`;
      const res = await axios.get<Department[]>(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });
      return res.data;
    } catch (err: any) {
      console.error('Erreur DepartmentService.getAll:', err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },

  /**
   * Récupère un département par ID
   */
  async getOne(id: string): Promise<Department> {
    try {
      const res = await axios.get<Department>(`${API_BASE}/departments/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });
      return res.data;
    } catch (err: any) {
      console.error('Erreur DepartmentService.getOne:', err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },

  /**
   * Crée un nouveau département
   */
  async create(dto: CreateDepartmentDto): Promise<Department> {
    try {
      const res = await axios.post<Department>(`${API_BASE}/departments`, dto, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });
      return res.data;
    } catch (err: any) {
      console.error('Erreur DepartmentService.create:', err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },

  /**
   * Met à jour un département
   */
  async update(id: string, dto: UpdateDepartmentDto): Promise<Department> {
    try {
      const res = await axios.patch<Department>(`${API_BASE}/departments/${id}`, dto, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });
      return res.data;
    } catch (err: any) {
      console.error('Erreur DepartmentService.update:', err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },

  /**
   * Supprime un département
   */
  async remove(id: string): Promise<void> {
    try {
      await axios.delete(`${API_BASE}/departments/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });
    } catch (err: any) {
      console.error('Erreur DepartmentService.remove:', err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },
};
