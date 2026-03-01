import axios from 'axios';

/* =====================================================
    TYPES
===================================================== */

export interface DashboardStats {
  totalDocuments: number;
  recentUploads: number;
  storageUsed: number;
  storageLimit: number | null;
  storageRemaining: number | null;
  activeUsers: number;
  planName?: string;
  usersCount?: number;         // nombre total d'utilisateurs
  departmentsCount?: number;   // nombre total de départements
}

export interface Owner {
  id: string;
  name?: string;
}

export interface DocumentItem {
  id: string;
  title: string;           // aligné avec l'entité Document
  filename: string;
  size: number;
  createdAt: string;
  owner?: Owner;
  uploaderName?: string;
  tags?: string[];
}

export interface DashboardResponse {
  stats: DashboardStats;
  recentDocuments: DocumentItem[];
  recentActivity?: any[];
}

export interface CompanyStats {
  id: string;
  name: string;
  isActive: boolean;
  plan: string;
  storageLimit: number | null;
  storageUsed: number;
  documentCount: number;
  userCount: number;
  departmentsCount?: number;
  subscriptionEnd: string | null;
}

export interface GlobalStats {
  totalCompanies: number;
  activeCompanies: number;
  totalDocuments: number;
  recentUploads: number;
  totalStorageUsed: number;
  activeUsers: number;
  totalUsers: number;
}

export interface GlobalDashboardResponse {
  global: GlobalStats;
  perCompany: CompanyStats[];
  recentActivity: any[];
}

/* =====================================================
    CONFIG
===================================================== */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
});

/* =====================================================
    SERVICE
===================================================== */

export const DashboardService = {

  async getCompanyDashboard(companyId: string): Promise<DashboardResponse> {
    if (!companyId) throw new Error('companyId manquant');

    try {
      const res = await axios.get<DashboardResponse>(
        `${API_BASE}/stats/company/${companyId}`,
        { headers: authHeader() },
      );

      if (!res.data?.stats || !res.data?.recentDocuments) {
        throw new Error('Réponse dashboard invalide');
      }

      const stats = res.data.stats;

      // Calcul du stockage restant
      stats.storageRemaining =
        stats.storageLimit !== null
          ? Math.max(stats.storageLimit - stats.storageUsed, 0)
          : null;

      // S'assurer que recentActivity existe
      const recentActivity = res.data.recentActivity || [];

      return { ...res.data, stats, recentActivity };
    } catch (err: any) {
      console.error(
        'Erreur DashboardService.getCompanyDashboard:',
        err.response?.data || err.message,
      );
      throw new Error(err.response?.data?.message || err.message);
    }
  },

  async getGlobalDashboard(): Promise<GlobalDashboardResponse> {
    try {
      const res = await axios.get<GlobalDashboardResponse>(
        `${API_BASE}/stats/global`,
        { headers: authHeader() },
      );

      // fallback si recentActivity absent
      const recentActivity = res.data.recentActivity || [];

      return { ...res.data, recentActivity };
    } catch (err: any) {
      console.error(
        'Erreur DashboardService.getGlobalDashboard:',
        err.response?.data || err.message,
      );
      throw new Error(err.response?.data?.message || err.message);
    }
  },
};