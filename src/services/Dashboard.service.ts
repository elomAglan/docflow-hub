import axios from "axios";

// 1. Assure-toi que cette interface est bien EXPORTÉE
export interface DashboardResponse {
  stats: {
    storageUsed: number;
    storageLimit: number | null;
    storageRemaining: number | null; // Ajouté pour la cohérence
    [key: string]: any; // Pour les autres stats (utilisateurs, docs, etc.)
  };
  [key: string]: any;
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const getAuthHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
  }
});

export const DashboardService = {
  async getCompanyDashboard(companyId: string): Promise<DashboardResponse> {
    if (!companyId) throw new Error("ID de l'entreprise manquant");

    try {
      const { data } = await axios.get<DashboardResponse>(
        `${API_BASE}/stats/company/${companyId}`,
        getAuthHeader()
      );

      // 2. Calculer le stockage restant de manière sécurisée
      const stats = { ...data.stats };
      
      stats.storageRemaining =
        stats.storageLimit !== null
          ? Math.max(stats.storageLimit - (stats.storageUsed || 0), 0)
          : null;

      return { ...data, stats };
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || "Erreur serveur";
      console.error("Dashboard Fetch Error:", message);
      throw new Error(message);
    }
  },
};