// src/services/Dashboard.service.ts
import axios from 'axios';

// 🔹 Types pour les stats (cohérent avec ton backend)
export interface DashboardStats {
  totalDocuments: number;
  recentUploads: number;
  storageUsed: number; // en octets
  activeUsers: number;
}

export interface Owner {
  id: string;
  name: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  previewUrl?: string;
  tags?: string[];
  owner?: Owner;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  action: string; // ex: "UPLOAD", "DOWNLOAD", etc.
  actor: {
    id: string;
    name: string;
  };
  details: string;
  timestamp: string;
}

export interface DashboardResponse {
  stats: DashboardStats;
  recentDocuments: DocumentItem[];
  recentActivity: AuditEvent[]; // 🔹 Activités récentes
}

// 🔹 URL de l’API
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// 🔹 Service Dashboard
export const DashboardService = {
  /**
   * Récupère les stats du dashboard pour une company
   * Inclut documents récents + activités récentes
   */
  async getCompanyDashboard(companyId: string): Promise<DashboardResponse> {
    if (!companyId) throw new Error('companyId manquant');

    try {
      const res = await axios.get<DashboardResponse>(`${API_BASE}/stats/company/${companyId}`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });

      // Vérification simple
      if (!res.data.stats || !res.data.recentDocuments || !res.data.recentActivity) {
        throw new Error('Données du dashboard incomplètes');
      }

      return res.data;
    } catch (err: any) {
      console.error('Erreur en récupérant les stats du dashboard:', err.response?.data || err.message);
      throw err;
    }
  },
};
