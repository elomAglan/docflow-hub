import axios from "axios";
import { Plan } from "../types/plan";

const API_URL = (import.meta.env?.VITE_API_URL) || "http://localhost:3000";

export const plansService = {
  async getPlans(): Promise<Plan[]> {
    const response = await axios.get<Plan[]>(`${API_URL}/plans`);
    return response.data;
  },

  /**
   * 🔹 Créer un nouveau plan
   */
  async createPlan(planData: Partial<Plan>): Promise<Plan> {
    // On extrait uniquement ce dont on a besoin pour éviter d'envoyer des champs parasites
    const { id, ...cleanData } = planData; 
    
    const payload = { ...cleanData };
    
    if (payload.storageLimit) {
      payload.storageLimit = payload.storageLimit * Math.pow(1024, 3);
    }

    const response = await axios.post<Plan>(`${API_URL}/plans`, payload);
    return response.data;
  },

  /**
   * 🔹 Mettre à jour un plan existant
   */
  async updatePlan(id: string, updateData: Partial<Plan>): Promise<Plan> {
    // ⚠️ CRUCIAL : On retire l'id et les dates du payload JSON
    // NestJS rejette la requête si l'ID est dans le body d'un PATCH
    const { id: _, createdAt, updatedAt, ...cleanData } = updateData as any;

    const payload = { ...cleanData };

    if (payload.storageLimit) {
      payload.storageLimit = payload.storageLimit * Math.pow(1024, 3);
    }

    // L'ID est passé dans l'URL, pas dans le payload
    const response = await axios.patch<Plan>(`${API_URL}/plans/${id}`, payload);
    return response.data;
  },

  async deletePlan(id: string): Promise<void> {
    await axios.delete(`${API_URL}/plans/${id}`);
  },

  bytesToGB(bytes: number): number {
    return bytes / Math.pow(1024, 3);
  }
};