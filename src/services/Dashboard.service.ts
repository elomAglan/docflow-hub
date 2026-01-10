// src/services/Dashboard.service.ts
import axios from 'axios';

/* =====================================================
    TYPES
===================================================== */

export interface DashboardStats {
  totalDocuments: number;
  recentUploads: number;
  storageUsed: number; // octets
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

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:3000';

/* =====================================================
    SERVICE
===================================================== */

export const DashboardService = {
  /**
   * Récupère les stats + documents récents d’une company
   */
  async getCompanyDashboard(
    companyId: string,
  ): Promise<DashboardResponse> {
    if (!companyId) {
      throw new Error('companyId manquant');
    }

    try {
      const res = await axios.get<DashboardResponse>(
        `${API_BASE}/stats/company/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${
              localStorage.getItem('token') || ''
            }`,
          },
        },
      );

      if (!res.data?.stats || !res.data?.recentDocuments) {
        throw new Error('Réponse dashboard invalide');
      }

      return res.data;
    } catch (err: any) {
      console.error(
        'Erreur DashboardService:',
        err.response?.data || err.message,
      );
      throw err;
    }
  },
};
