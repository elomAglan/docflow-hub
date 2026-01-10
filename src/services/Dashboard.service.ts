// src/services/Dashboard.service.ts
import axios from 'axios';

/* =====================================================
    TYPES
===================================================== */

export interface DashboardStats {
  totalDocuments: number;
  recentUploads: number;
  storageUsed: number;   // octets utilisés
  storageLimit: number | null; // null = illimité
  storageRemaining: number | null; // calculé automatiquement, null = illimité
  activeUsers: number;
}

export interface Owner {
  id: string;
  name?: string;
}

export interface DocumentItem {
  id: string;
  originalName: string;
  filename: string;
  size: number; // taille du document en octets
  createdAt: string;
  owner?: Owner;
  uploaderName?: string;
  tags?: string[];
}

export interface DashboardResponse {
  stats: DashboardStats;
  recentDocuments: DocumentItem[];
}

/* =====================================================
    CONFIG
===================================================== */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/* =====================================================
    SERVICE
===================================================== */

export const DashboardService = {
  /**
   * Récupère les stats + documents récents d’une company
   */
  async getCompanyDashboard(companyId: string): Promise<DashboardResponse> {
    if (!companyId) {
      throw new Error('companyId manquant');
    }

    try {
      const res = await axios.get<DashboardResponse>(
        `${API_BASE}/stats/company/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
          },
        }
      );

      if (!res.data?.stats || !res.data?.recentDocuments) {
        throw new Error('Réponse dashboard invalide');
      }

      // 🔹 Calculer le stockage restant si storageLimit défini
      const stats = res.data.stats;
      stats.storageRemaining =
        stats.storageLimit !== null
          ? Math.max(stats.storageLimit - stats.storageUsed, 0)
          : null;

      return {
        ...res.data,
        stats,
      };
    } catch (err: any) {
      console.error('Erreur DashboardService:', err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },
};
