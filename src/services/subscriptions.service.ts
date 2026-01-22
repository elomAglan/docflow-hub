// src/services/subscriptions.service.ts
import { Company } from '../types/company';

const API_URL = 'http://localhost:3000';

/** 🔹 Génère les headers avec token JWT */
const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/** 🔹 Gestion uniforme des réponses API */
const handleResponse = async <T>(res: Response): Promise<T> => {
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errorMsg = Array.isArray(data?.message)
      ? data.message[0]
      : data?.message;

    throw new Error(errorMsg || `Erreur API (${res.status})`);
  }

  return data as T;
};

export const subscriptionsService = {
  /** 🔹 Super admin : récupérer toutes les entreprises */
  getCompanies: async (): Promise<Company[]> => {
    const res = await fetch(`${API_URL}/companies`, { headers: getHeaders() });
    return handleResponse<Company[]>(res);
  },

  /** 🔹 Renouveler un abonnement pour une entreprise (plan limité uniquement) */
  renewSubscription: async (companyId: string): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/${companyId}/renew`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse<Company>(res);
  },

  /** 🔹 Bloquer un abonnement pour une entreprise */
  blockSubscription: async (companyId: string): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/${companyId}/block`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse<Company>(res);
  },

  /** 🔹 Réactiver un abonnement pour une entreprise */
  reactivateSubscription: async (companyId: string): Promise<Company> => {
    const res = await fetch(`${API_URL}/companies/${companyId}/reactivate`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse<Company>(res);
  },

  /** 🔹 Récupérer tous les plans disponibles */
  getPlans: async (): Promise<any[]> => {
    const res = await fetch(`${API_URL}/plans`, {
      headers: getHeaders(),
    });
    return handleResponse<any[]>(res);
  },
};
