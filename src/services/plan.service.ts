import { api } from "@/lib/api";
import { Plan } from "../types/plan";

export const plansService = {
  /** 🔹 Récupérer tous les plans (reçoit des Go du backend) */
  async getPlans(): Promise<Plan[]> {
    const response = await api.get<Plan[]>("/plans");
    return response.data;
  },

  /** 🔹 Créer un nouveau plan (envoie des Go au backend) */
  async createPlan(planData: Partial<Plan>): Promise<Plan> {
    const { id: _id, ...payload } = planData;
    // On envoie la valeur telle quelle (ex: 10), le backend fera le * 1024^3
    const response = await api.post<Plan>("/plans", payload);
    return response.data;
  },

  /** 🔹 Mettre à jour un plan (envoie des Go au backend) */
  async updatePlan(id: string, updateData: Partial<Plan>): Promise<Plan> {
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...payload } = updateData as Partial<Plan> & {
      createdAt?: string;
      updatedAt?: string;
    };
    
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