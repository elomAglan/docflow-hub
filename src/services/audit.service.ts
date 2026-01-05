// @/services/audit.service.ts
import axios from "axios";

// Crée une instance Axios
const api = axios.create({
  baseURL: "http://localhost:3000", // backend NestJS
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
}

export enum AuditSeverity {
  INFO = "INFO",
  WARNING = "WARNING",
  CRITICAL = "CRITICAL",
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
  createdAt: string;
  updatedAt: string;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  action?: AuditAction;
  userId?: string;
  documentId?: string;
  startDate?: string;
  endDate?: string;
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
// Service Audit Axios
// -----------------------------
export const AuditService = {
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

    return api.get<AuditResponse>("/audit", { params }).then(res => res.data);
  },

  getByDocument: (documentId: string) => {
    return AuditService.getAll({ documentId, page: 1, limit: 50 });
  },

  getByUser: (userId: string) => {
    return AuditService.getAll({ userId, page: 1, limit: 50 });
  },
};
