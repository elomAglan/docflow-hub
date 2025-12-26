import axios from "axios";

// Crée une instance Axios
const api = axios.create({
  baseURL: "http://localhost:3000",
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

// Interceptor pour gérer les erreurs globales
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirection ou message pour login
      console.error("401 Unauthorized - Token manquant ou expiré");
      // Exemple : window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const CategoryService = {
  // Récupère toutes les catégories, option search
  getAll: (search?: string) => {
    return api.get("/categories", {
      params: search ? { search } : {},
    });
  },

  // Récupère une catégorie par id
  getOne: (id: string) => {
    return api.get(`/categories/${id}`);
  },

  // Crée une nouvelle catégorie
  create: (data: { name: string; description?: string; color?: string }) => {
    return api.post("/categories", data);
  },

  // Met à jour une catégorie
  update: (id: string, data: { name?: string; description?: string; color?: string }) => {
    return api.patch(`/categories/${id}`, data);
  },

  // Supprime une catégorie
  delete: (id: string) => {
    return api.delete(`/categories/${id}`);
  },
};
