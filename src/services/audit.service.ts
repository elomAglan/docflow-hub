// @/services/audit.service.ts
import axios from "axios";

// -----------------------------
// Axios Instance
// -----------------------------
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token") || localStorage.getItem("access_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("401 Unauthorized - Token manquant ou expiré");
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
  LOGOUT = "LOGOUT", // 🔹 AJOUTÉ : Pour résoudre l'erreur TS2367
  ARCHIVE = "ARCHIVE",
  RESTORE = "RESTORE",
  PERMANENT_DELETE = "PERMANENT_DELETE",
  ADD_MEMBER = "ADD_MEMBER",
  REMOVE_MEMBER = "REMOVE_MEMBER",
  ASSIGN_MANAGER = "ASSIGN_MANAGER",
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
  categoryId?: string;
  categoryName?: string;
  departmentId?: string;
  departmentName?: string;
  action: AuditAction;
  severity: AuditSeverity;
  metadata?: Record<string, any>;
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
  categoryId?: string;
  departmentId?: string;
  startDate?: string;
  endDate?: string;
  archived?: boolean | string;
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
    if (filters.categoryId) params.categoryId = filters.categoryId;
    if (filters.departmentId) params.departmentId = filters.departmentId;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.archived !== undefined) params.archived = filters.archived;

    return api.get<AuditResponse>("/audit", { params }).then(res => res.data);
  },

  getByDepartment: (departmentId: string, page = 1, limit = 50) => {
    return AuditService.getAll({ departmentId, page, limit });
  },

  getByDocument: (documentId: string, page = 1, limit = 50, archived?: boolean) => {
    return AuditService.getAll({ documentId, page, limit, archived });
  },

  getByUser: (userId: string, page = 1, limit = 50, archived?: boolean) => {
    return AuditService.getAll({ userId, page, limit, archived });
  },

  getArchived: (page = 1, limit = 50) => {
    return AuditService.getAll({ page, limit, archived: true });
  },

  getActive: (page = 1, limit = 50) => {
    return AuditService.getAll({ page, limit, archived: false });
  },
};