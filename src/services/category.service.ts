import axios from "axios";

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
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
    }

    const backendMessage = error.response?.data?.message;
    if (backendMessage) {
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
  parentId?: string | null;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  color?: string;
  parentId?: string | null;
  children?: Category[];
  count?: number;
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

  // Liste plate (avec recherche optionnelle)
  getAll: async (search?: string): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories", {
      params: search ? { search } : {},
    });
    return response.data;
  },

  // Arbre complet imbriqué (catégories + sous-dossiers)
  getTree: async (): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories/tree");
    return response.data;
  },

  // Enfants directs d'une catégorie
  getChildren: async (parentId: string): Promise<Category[]> => {
    const response = await api.get<Category[]>(`/categories/${parentId}/children`);
    return response.data;
  },

  // Chemin complet vers une catégorie (breadcrumb)
  getBreadcrumb: async (id: string): Promise<Category[]> => {
    const response = await api.get<Category[]>(`/categories/${id}/breadcrumb`);
    return response.data;
  },

  // Détail d'une catégorie
  getOne: async (id: string): Promise<Category> => {
    const response = await api.get<Category>(`/categories/${id}`);
    return response.data;
  },

  // Créer une catégorie (racine si pas de parentId, sous-dossier sinon)
  create: async (data: CategoryDto): Promise<Category> => {
    const response = await api.post<Category>("/categories", data);
    return response.data;
  },

  // Modifier nom, description, couleur ou déplacer (changer parentId)
  update: async (id: string, data: Partial<CategoryDto>): Promise<Category> => {
    const response = await api.patch<Category>(`/categories/${id}`, data);
    return response.data;
  },

  // Supprimer (bloqué si sous-dossiers ou documents présents)
  delete: async (id: string): Promise<DeleteCategoryResponse> => {
    const response = await api.delete<DeleteCategoryResponse>(`/categories/${id}`);
    return response.data;
  },
};