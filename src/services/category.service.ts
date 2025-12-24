import axios from "axios";

// Crée une instance Axios
const api = axios.create({
  baseURL: "http://localhost:3000", 
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, 
});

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
  // AJOUT : color est maintenant accepté
  create: (data: { name: string; description?: string; color?: string }) => {
    return api.post("/categories", data);
  },

  // Met à jour une catégorie
  // AJOUT : color est maintenant accepté en option
  update: (id: string, data: { name?: string; description?: string; color?: string }) => {
    return api.patch(`/categories/${id}`, data);
  },

  // Supprime une catégorie
  delete: (id: string) => {
    return api.delete(`/categories/${id}`);
  },
};