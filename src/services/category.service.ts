import axios from "axios";
// ✅ Si l'import direct échoue, on peut utiliser le type interne ou s'en passer
// car Axios le fournit souvent via l'inférence. 

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/* ======================================================
    INTERCEPTORS
   ====================================================== */

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 1. Gestion de la session
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
    }

    // 2. Extraction du message précis du Backend (NestJS)
    // On vérifie si NestJS a envoyé un message personnalisé
    const backendMessage = error.response?.data?.message;

    if (backendMessage) {
      // Si NestJS renvoie un tableau (validation DTO), on prend le premier.
      // Sinon on prend le message direct.
      error.message = Array.isArray(backendMessage) 
        ? backendMessage[0] 
        : backendMessage;
    }

    return Promise.reject(error);
  }
);

/* ======================================================
    INTERFACES
   ====================================================== */

export interface CategoryDto {
  name: string;
  description?: string;
  color?: string;
}

export interface DeleteCategoryResponse {
  message: string;
  id: string;
  name: string;
}

/* ======================================================
    SERVICE
   ====================================================== */

export const CategoryService = {
  
  getAll: async (search?: string) => {
    const response = await api.get<any[]>("/categories", {
      params: search ? { search } : {},
    });
    return response.data;
  },

  getOne: async (id: string) => {
    const response = await api.get<any>(`/categories/${id}`);
    return response.data;
  },

  create: async (data: CategoryDto) => {
    const response = await api.post<any>("/categories", data);
    return response.data;
  },

  update: async (id: string, data: Partial<CategoryDto>) => {
    const response = await api.patch<any>(`/categories/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<DeleteCategoryResponse>(`/categories/${id}`);
    return response.data;
  },
};