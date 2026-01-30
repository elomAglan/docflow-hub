import axios from "axios";
import { Plan } from "../types/plan";

const API_URL = (import.meta.env?.VITE_API_URL) || "http://localhost:3000";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const plansService = {
  /** 🔹 Récupérer tous les plans (reçoit des Go du backend) */
  async getPlans(): Promise<Plan[]> {
    const response = await api.get<Plan[]>("/plans");
    return response.data;
  },

  /** 🔹 Créer un nouveau plan (envoie des Go au backend) */
  async createPlan(planData: Partial<Plan>): Promise<Plan> {
    const { id, ...payload } = planData as any;
    // On envoie la valeur telle quelle (ex: 10), le backend fera le * 1024^3
    const response = await api.post<Plan>("/plans", payload);
    return response.data;
  },

  /** 🔹 Mettre à jour un plan (envoie des Go au backend) */
  async updatePlan(id: string, updateData: Partial<Plan>): Promise<Plan> {
    const { id: _, createdAt, updatedAt, ...payload } = updateData as any;
    
    // Le backend s'occupe de la conversion si storageLimit est présent
    const response = await api.patch<Plan>(`/plans/${id}`, payload);
    return response.data;
  },

  async deletePlan(id: string): Promise<void> {
    await api.delete(`/plans/${id}`);
  },

  /** * 🔹 Optionnel : Cette fonction ne sert plus à rien pour les appels API,
   * mais tu peux la garder si tu as besoin de convertir des données 
   * locales qui seraient encore en octets.
   */
  bytesToGB(bytes: number | undefined | null): number {
    if (!bytes || bytes < 1024) return 0;
    return Math.round((bytes / Math.pow(1024, 3)) * 100) / 100;
  }
};