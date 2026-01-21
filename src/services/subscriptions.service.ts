// src/services/subscriptions.service.ts
import { Company } from './companies.service';

const API_URL = "http://localhost:3000";

/** 🔹 Utilitaire pour récupérer les headers avec token */
const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/** 🔹 Gestion uniforme des réponses */
const handleResponse = async <T>(res: Response): Promise<T> => {
  const data = await res.json().catch(() => ({})); // au cas où le corps n'est pas JSON
  if (!res.ok) {
    const errorMsg = Array.isArray(data?.message) ? data.message[0] : data?.message;
    throw new Error(errorMsg || `Erreur inconnue de l'API (${res.status})`);
  }
  return data as T;
};

export const subscriptionsService = {
  /** 🔹 Récupérer toutes les entreprises (super admin) */
  getCompanies: async (): Promise<Company[]> => {
    const res = await fetch(`${API_URL}/companies`, {
      headers: getHeaders(),
    });
    return handleResponse<Company[]>(res);
  },

  /** 🔹 Renouveler un abonnement */
  renewSubscription: async (companyId: string, durationDays: number): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/${companyId}/renew`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify({ durationDays }),
    });
    return handleResponse<Company>(res);
  },

  /** 🔹 Bloquer un abonnement */
  blockSubscription: async (companyId: string): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/${companyId}/block`, {
      method: "PATCH",
      headers: getHeaders(),
    });
    return handleResponse<Company>(res);
  },
};
