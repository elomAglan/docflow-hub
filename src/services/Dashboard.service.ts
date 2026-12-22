import { api } from "@/lib/api";

/** Réponse de GET /dashboard pour l'entreprise courante. */
export interface DashboardResponse {
  stats: {
    totalDocuments: number;
    recentUploads: number;
    activeUsers: number;
    storageUsed: number;
    storageLimit: number | null;
    storageRemaining: number | null;
  };
  recentDocuments: Array<{
    id: string;
    originalName: string;
    filename?: string;
    size?: number;
    mimeType?: string;
    createdAt: string;
    owner?: { name?: string } | null;
  }>;
}



export const DashboardService = {
  async getCompanyDashboard(companyId: string): Promise<DashboardResponse> {
    if (!companyId) throw new Error("ID de l'entreprise manquant");

    const { data } = await api.get<DashboardResponse>(`/stats/company/${companyId}`);

    // Stockage restant, jamais négatif ; null si le plan est illimité
    const stats = { ...data.stats };
    stats.storageRemaining =
      stats.storageLimit !== null ? Math.max(stats.storageLimit - (stats.storageUsed || 0), 0) : null;

    return { ...data, stats };
  },
};
