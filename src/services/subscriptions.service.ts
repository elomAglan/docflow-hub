import { Company } from '../types/company';
import { Plan } from '../types/plan';

/* eslint-disable @typescript-eslint/no-explicit-any -- réponses d'abonnement non typées côté backend */
import { api, filenameFromDisposition, saveBlob, unwrap } from '@/lib/api';

export const subscriptionsService = {
  /** Télécharge le reçu PDF d'un abonnement. */
  downloadReceipt: async (subscriptionId: string): Promise<void> => {
    const res = await api.get<Blob>(`/subscriptions/history/${subscriptionId}/receipt`, {
      responseType: 'blob',
      headers: { Accept: 'application/pdf' },
    });
    const filename = filenameFromDisposition(res.headers['content-disposition'], `recu_${subscriptionId}.pdf`);
    saveBlob(res.data, filename);
  },

  getHistory: (): Promise<any[]> => api.get<any[]>('/subscriptions/history').then(unwrap),

  getCompanies: (): Promise<Company[]> => api.get<Company[]>('/companies').then(unwrap),

  renewSubscription: (companyId: string): Promise<any> =>
    api.patch(`/subscriptions/${companyId}/renew`).then(unwrap),

  blockSubscription: (companyId: string): Promise<any> =>
    api.patch(`/subscriptions/${companyId}/block`).then(unwrap),

  reactivateSubscription: (companyId: string): Promise<any> =>
    api.patch(`/subscriptions/${companyId}/reactivate`).then(unwrap),

  /** Upgrade immédiat (le plan est choisi par le backend). */
  upgradeSubscription: (companyId: string, amountPaid?: number): Promise<any> =>
    api.patch(`/subscriptions/${companyId}/upgrade`, { amountPaid }).then(unwrap),

  /** Downgrade différé vers le plan choisi. */
  requestDowngrade: (companyId: string, plan: Plan): Promise<any> =>
    api.patch(`/subscriptions/${companyId}/request-downgrade`, { planId: plan.id }).then(unwrap),

  getPlans: (): Promise<Plan[]> => api.get<Plan[]>('/plans').then(unwrap),
};
