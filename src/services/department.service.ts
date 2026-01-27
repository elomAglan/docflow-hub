import axios from 'axios';
// 🔹 Importez le type User depuis le service utilisateur pour être cohérent partout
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

// 🔹 Ajout du companyId car votre Backend le demande obligatoirement (Validation UUID)
export interface CreateDepartmentDto {
  name: string;
  description?: string;
  companyId: string; // 👈 Obligatoire pour le backend actuel
}

export interface UpdateDepartmentDto {
  name?: string;
  description?: string;
  // companyId?: string; // Généralement on ne change pas la company d'un dept
}

/* =====================================================
    CONFIG AXIOS
===================================================== */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* =====================================================
    SERVICE
===================================================== */

export const DepartmentService = {
  async getAll(): Promise<Department[]> {
    try {
      const res = await api.get<Department[]>('/departments');
      return res.data;
    } catch (err: any) {
      throw this.handleError(err, 'getAll');
    }
  },

  async getOne(id: string): Promise<Department> {
    try {
      const res = await api.get<Department>(`/departments/${id}`);
      return res.data;
    } catch (err: any) {
      throw this.handleError(err, 'getOne');
    }
  },

  async create(dto: CreateDepartmentDto): Promise<Department> {
    try {
      // 🔹 On envoie le dto qui contient maintenant le name, description ET companyId
      const res = await api.post<Department>('/departments', dto);
      return res.data;
    } catch (err: any) {
      throw this.handleError(err, 'create');
    }
  },

  async update(id: string, dto: UpdateDepartmentDto): Promise<Department> {
    try {
      const res = await api.patch<Department>(`/departments/${id}`, dto);
      return res.data;
    } catch (err: any) {
      throw this.handleError(err, 'update');
    }
  },

  async remove(id: string): Promise<void> {
    try {
      await api.delete(`/departments/${id}`);
    } catch (err: any) {
      throw this.handleError(err, 'remove');
    }
  },

  async assignManager(departmentId: string, userId: string): Promise<Department> {
    try {
      const res = await api.patch<Department>(
        `/departments/${departmentId}/manager/${userId}`
      );
      return res.data;
    } catch (err: any) {
      throw this.handleError(err, 'assignManager');
    }
  },

  handleError(err: any, method: string) {
    // Récupère le message d'erreur du backend (NestJS renvoie souvent un tableau de messages)
    const backendMessage = err.response?.data?.message;
    const message = Array.isArray(backendMessage) 
      ? backendMessage.join(', ') 
      : backendMessage || err.message || 'Erreur inconnue';

    console.error(`Erreur DepartmentService.${method}:`, message);
    return new Error(message);
  }
};