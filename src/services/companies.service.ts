import { api, unwrap } from "@/lib/api";

// 1. Les Interfaces
export interface Plan {
  id: string;
  name: string;
  storageLimit: number;
  monthlyPrice: number;
  maxUsers: number;
  durationDays: number;
}

export interface Company {
  id: string;
  name: string;
  companyType: string;
  country: string;
  city: string;
  phonePrimary: string;
  phoneSecondary?: string;
  plan: Plan;
  subscriptionStart: string;
  subscriptionEnd: string | null;
  isActive: boolean;
  usersCount: number;
  storageUsed: number;
  users?: unknown[];
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface CreateCompanyData {
  companyName: string;
  companyType: string;
  country: string;
  city: string;
  phonePrimary: string;
  phoneSecondary?: string;
  planId: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export interface CreateCompanyResponse {
  message: string;
  companyId: string;
}

// 2. Les Constantes et Utilitaires (Indispensables pour corriger tes erreurs)
export const companiesService = {
  /** Crée une entreprise et son administrateur (Super Admin). */
  createCompany: (data: CreateCompanyData): Promise<CreateCompanyResponse> =>
    api.post<CreateCompanyResponse>("/companies", data).then(unwrap),

  getMyCompany: (): Promise<Company> => api.get<Company>("/companies/me").then(unwrap),

  updateMyCompany: (data: Partial<Omit<Company, "id" | "plan" | "isActive" | "usersCount">>): Promise<Company> =>
    api.patch<Company>("/companies/me", data).then(unwrap),

  /** Liste de toutes les entreprises (Super Admin). */
  getAllCompanies: (): Promise<Company[]> => api.get<Company[]>("/companies").then(unwrap),
};
