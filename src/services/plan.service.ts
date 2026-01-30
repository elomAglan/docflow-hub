import axios from "axios";
import { Plan } from "../types/plan";

/**
 * 🛠 Correction de l'erreur "process is not defined"
 * On utilise import.meta.env pour Vite, ou une valeur par défaut.
 */
const API_URL = (import.meta.env?.VITE_API_URL) || "http://localhost:3000";

export const plansService = {
  /**
   * 🔹 Récupérer tous les plans
   */
  async getPlans(): Promise<Plan[]> {
    const response = await axios.get<Plan[]>(`${API_URL}/plans`);
    return response.data;
  },

  /**
   * 🔹 Créer un nouveau plan
   */
  async createPlan(planData: Partial<Plan>): Promise<Plan> {
    const payload = { ...planData };
    
    // On convertit les Go saisis en Octets (Bytes) avant l'envoi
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
    const payload = { ...updateData };

    if (payload.storageLimit) {
      payload.storageLimit = payload.storageLimit * Math.pow(1024, 3);
    }

    const response = await axios.patch<Plan>(`${API_URL}/plans/${id}`, payload);
    return response.data;
  },

  /**
   * 🔹 Supprimer un plan
   */
  async deletePlan(id: string): Promise<void> {
    await axios.delete(`${API_URL}/plans/${id}`);
  },

  /**
   * 🛠 Helper : Convertit les Octets en Go pour l'affichage UI
   */
  bytesToGB(bytes: number): number {
    return bytes / Math.pow(1024, 3);
  }
};