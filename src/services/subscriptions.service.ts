// src/services/subscriptions.service.ts
import { Company } from '../types/company';
import { Plan } from '../types/plan';

const API_URL = 'http://localhost:3000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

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
  /** 🔹 Télécharger un reçu (PDF) */
  downloadReceipt: async (subscriptionId: string): Promise<void> => {
    const res = await fetch(`${API_URL}/subscriptions/history/${subscriptionId}/receipt`, {
      headers: {
        ...getHeaders(),
        // On attend un PDF, donc pas besoin de forcer text/plain ici
        'Accept': 'application/pdf', 
      },
    });

    if (!res.ok) throw new Error("Impossible de télécharger le reçu PDF.");

    // Récupération du nom de fichier via les headers Content-Disposition
    const contentDisposition = res.headers.get('Content-Disposition');
    let filename = `recu_${subscriptionId}.pdf`; // Extension PDF par défaut
    
    if (contentDisposition && contentDisposition.includes('filename=')) {
      // Nettoyage plus propre du nom de fichier
      filename = contentDisposition
        .split('filename=')[1]
        .split(';')[0]
        .replace(/"/g, '');
    }

    // Conversion en Blob (binary large object) pour le PDF
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    
    // Création du lien temporaire pour déclencher le téléchargement
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    
    // Nettoyage de la mémoire et du DOM
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /** 🔹 Récupérer l'historique (Audit Trail) */
  getHistory: async (): Promise<any[]> => {
    const res = await fetch(`${API_URL}/subscriptions/history`, { 
      headers: getHeaders() 
    });
    return handleResponse<any[]>(res);
  },

  /** 🔹 Récupérer toutes les entreprises */
  getCompanies: async (): Promise<Company[]> => {
    const res = await fetch(`${API_URL}/companies`, { headers: getHeaders() });
    return handleResponse<Company[]>(res);
  },

  /** 🔹 Renouveler un abonnement */
  renewSubscription: async (companyId: string): Promise<any> => {
    const res = await fetch(`${API_URL}/subscriptions/${companyId}/renew`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse<any>(res);
  },

  /** 🔹 Bloquer un abonnement */
  blockSubscription: async (companyId: string): Promise<any> => {
    const res = await fetch(`${API_URL}/subscriptions/${companyId}/block`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse<any>(res);
  },

  /** 🔹 Réactiver un abonnement */
  reactivateSubscription: async (companyId: string): Promise<any> => {
    const res = await fetch(`${API_URL}/subscriptions/${companyId}/reactivate`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse<any>(res);
  },

  /** 🔹 Upgrade immédiat */
  upgradeSubscription: async (
    companyId: string,
    plan: Plan,
    amountPaid?: number
  ): Promise<any> => {
    const res = await fetch(`${API_URL}/subscriptions/${companyId}/upgrade`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ planId: plan.id, amountPaid }),
    });
    return handleResponse<any>(res);
  },

  /** 🔹 Downgrade différé */
  requestDowngrade: async (companyId: string, plan: Plan): Promise<any> => {
    const res = await fetch(`${API_URL}/subscriptions/${companyId}/request-downgrade`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ planId: plan.id }),
    });
    return handleResponse<any>(res);
  },

  /** 🔹 Récupérer tous les plans disponibles */
  getPlans: async (): Promise<Plan[]> => {
    const res = await fetch(`${API_URL}/plans`, { headers: getHeaders() });
    return handleResponse<Plan[]>(res);
  },
};