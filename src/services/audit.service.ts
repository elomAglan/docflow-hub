// @/services/audit.service.ts
import axios from "axios";

// -----------------------------
// Axios Instance
// -----------------------------
const api = axios.create({
  baseURL: "http://localhost:3000", // ton backend NestJS
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor pour ajouter automatiquement le token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token") || localStorage.getItem("access_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor pour gérer les erreurs globales
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("401 Unauthorized - Token manquant ou expiré");
      // Exemple : window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// -----------------------------
// Types & Interfaces
// -----------------------------
export enum AuditAction {
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  DOWNLOAD = "DOWNLOAD",
  VIEW = "VIEW",
  LOGIN = "LOGIN",
  ARCHIVE = "ARCHIVE", // ← ajouté pour l’archivage
}

export enum AuditSeverity {
  INFO = "info",
  WARNING = "warning",
  CRITICAL = "critical",
}

export interface AuditLog {
  id: string;
  userId?: string;
  userName: string;
  userRole?: string;
  companyId?: string;
  documentId?: string;
  documentName?: string;
  categoryName?: string;
  action: AuditAction;
  severity: AuditSeverity;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  action?: AuditAction;
  userId?: string;
  documentId?: string;
  startDate?: string;
  endDate?: string;
  archived?: boolean; // ← filtrage par archivage
}

export interface AuditResponse {
  data: AuditLog[];
  meta: {
    total: number;
    page: number;
    lastPage: number;
  };
}

// -----------------------------
// AuditService Front-End
// -----------------------------
export const AuditService = {
  /**
   * Récupère tous les logs avec filtres optionnels
   */
  getAll: (filters: AuditFilters = {}) => {
    const params: any = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    };
    if (filters.action) params.action = filters.action;
    if (filters.userId) params.userId = filters.userId;
    if (filters.documentId) params.documentId = filters.documentId;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.archived !== undefined) params.archived = filters.archived;

    return api.get<AuditResponse>("/audit", { params }).then(res => res.data);
  },

  /**
   * Récupère les logs d’un document spécifique
   */
  getByDocument: (documentId: string, archived?: boolean) => {
    return AuditService.getAll({ documentId, page: 1, limit: 50, archived });
  },

  /**
   * Récupère les logs d’un utilisateur spécifique
   */
  getByUser: (userId: string, archived?: boolean) => {
    return AuditService.getAll({ userId, page: 1, limit: 50, archived });
  },

  /**
   * Récupère uniquement les logs archivés
   */
  getArchived: (page = 1, limit = 50) => {
    return AuditService.getAll({ page, limit, archived: true });
  },

  /**
   * Récupère uniquement les logs non archivés
   */
  getActive: (page = 1, limit = 50) => {
    return AuditService.getAll({ page, limit, archived: false });
  },
};
