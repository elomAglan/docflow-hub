import axios from "axios";

// Utilisation d'une variable d'environnement pour l'URL si disponible
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Crée une instance Axios
const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor pour ajouter automatiquement le token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor pour gérer les erreurs globales (ex: 401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("401 Unauthorized - Session expirée");
      // Optionnel : localStorage.removeItem("token");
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

export const CategoryService = {
  /**
   * Récupère les catégories du département de l'utilisateur.
   * Le filtrage est géré côté serveur via le JWT.
   */
  getAll: (search?: string) => {
    return api.get("/categories", {
      params: search ? { search } : {},
    });
  },

  // Récupère une catégorie spécifique (le serveur vérifiera l'accès au département)
  getOne: (id: string) => {
    return api.get(`/categories/${id}`);
  },

  /**
   * Crée une catégorie.
   * Pas besoin d'envoyer companyId ou departmentId, le serveur les injecte.
   */
  create: (data: CategoryDto) => {
    return api.post("/categories", data);
  },

  // Met à jour une catégorie
  update: (id: string, data: Partial<CategoryDto>) => {
    return api.patch(`/categories/${id}`, data);
  },

  // Supprime une catégorie (le serveur vérifiera les permissions)
  delete: (id: string) => {
    return api.delete(`/categories/${id}`);
  },
};