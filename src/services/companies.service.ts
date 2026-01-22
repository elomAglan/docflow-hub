// src/services/companies.service.ts

// ✅ Types pour l'appel API
export interface Plan {
  id: string;
  name: string;
  storageLimit: number;
  monthlyPrice: number;
  maxUsers: number;
  durationDays: number; // Durée du plan en jours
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
  subscriptionStart: string; // ISO string
  subscriptionEnd: string | null; // ISO string ou null si illimité
  isActive: boolean;
  usersCount: number;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId?: string;
}

export interface CreateCompanyData {
  companyName: string;
  companyType: string;
  country: string;
  city: string;
  phonePrimary: string;
  phoneSecondary?: string;
  plan?: string; // optionnel
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export interface CreateCompanyResponse {
  company: Company;
  admin: Admin;
}

// ✅ URL en dur pour éviter l'erreur "process is not defined" dans le navigateur
const API_URL = "http://localhost:3000";

// 🔹 Fonction utilitaire pour les headers avec token
const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// 🔹 Fonction utilitaire pour gérer les erreurs API
const handleResponse = async <T>(res: Response): Promise<T> => {
  const data = await res.json();
  if (!res.ok) {
    const errorMsg = Array.isArray(data.message) ? data.message[0] : data.message;
    throw new Error(errorMsg || "Erreur inconnue de l'API");
  }
  return data as T;
};

// 🔹 Service
export const companiesService = {
  /** 🔹 Crée une nouvelle entreprise avec admin */
  createCompany: async (data: CreateCompanyData): Promise<CreateCompanyResponse> => {
    const res = await fetch(`${API_URL}/companies`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<CreateCompanyResponse>(res);
  },

  /** 🔹 Récupérer la company du user connecté */
  getMyCompany: async (): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/me`, {
      headers: getHeaders(),
    });
    return handleResponse<Company>(res);
  },

 /** 🔹 Mettre à jour la company du user connecté */
updateMyCompany: async (data: {
  name?: string;
  companyType?: string;
  country?: string;
  city?: string;
  phonePrimary?: string;
  phoneSecondary?: string;
}): Promise<Company> => {
  const res = await fetch(`${API_URL}/companies/me`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<Company>(res);
}
,
  /** 🔹 Récupérer toutes les entreprises (super admin) */
  getAllCompanies: async (): Promise<Company[]> => {
    const res = await fetch(`${API_URL}/companies`, {
      headers: getHeaders(),
    });
    return handleResponse<Company[]>(res);
  },
};
