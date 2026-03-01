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
  users?: any[];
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
const API_URL = "http://localhost:3000";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async <T>(res: Response): Promise<T> => {
  const data = await res.json();
  if (!res.ok) {
    const errorMsg = Array.isArray(data.message) ? data.message[0] : data.message;
    throw new Error(errorMsg || "Erreur serveur");
  }
  return data as T;
};

// 3. Le Service
export const companiesService = {
  /** 🔹 Crée une nouvelle entreprise (SuperAdmin) */
  createCompany: async (data: CreateCompanyData): Promise<CreateCompanyResponse> => {
    const res = await fetch(`${API_URL}/companies`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<CreateCompanyResponse>(res);
  },

  /** 🔹 Récupérer l'organisation de l'utilisateur actuel */
  getMyCompany: async (): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/me`, {
      method: "GET",
      headers: getHeaders(),
    });
    return handleResponse<Company>(res);
  },

  /** 🔹 Mettre à jour son organisation */
  updateMyCompany: async (data: Partial<Omit<Company, 'id' | 'plan' | 'isActive' | 'usersCount'>>): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/me`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<Company>(res);
  },

  /** 🔹 Liste globale (SuperAdmin) */
  getAllCompanies: async (): Promise<Company[]> => {
    const res = await fetch(`${API_URL}/companies`, {
      method: "GET",
      headers: getHeaders(),
    });
    return handleResponse<Company[]>(res);
  },
};