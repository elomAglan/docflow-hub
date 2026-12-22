/* =====================================================
   DASHBOARD TYPES (partagés)
===================================================== */

export interface DashboardStats {
  totalDocuments: number;
  recentUploads: number;
  storageUsed: number;
  storageLimit: number | null;
  storageRemaining: number | null;
  activeUsers: number;
  planName?: string;
}

export interface Owner {
  id: string;
  name?: string;
}

export interface DocumentItem {
  id: string;
  originalName: string;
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
  recentActivity?: unknown[];
}

/* ───────── GLOBAL ───────── */

export interface CompanyStats {
  id: string;
  name: string;
  isActive: boolean;
  plan: string;
  storageLimit: number | null;
  storageUsed: number;
  documentCount: number;
  userCount: number;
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
  recentActivity: unknown[];
}