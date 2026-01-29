export interface Company {
  id: string;
  name: string;
  phone?: string;

  /** 🔹 Plan actuel */
  plan: {
    id: string;
    name: string;
    storageLimit: number;
    monthlyPrice: number;
    maxUsers: number;
    durationDays: number;
  };

  /** 🔹 Dates d’abonnement */
  subscriptionStart?: string; // ISO string
  subscriptionEnd?: string | null;

  /** 🔹 Statut actif ou bloqué */
  isActive: boolean;

  /** 🔹 Nombre d’utilisateurs dans l’entreprise */
  usersCount?: number;

  /** 🔹 Blocage et jours restants */
  blockedAt?: string | null; // ISO string
  remainingDays?: number | null;

  /** 🔹 Downgrade différé */
  nextPlan?: {
    id: string;
    name: string;
    storageLimit: number;
    monthlyPrice: number;
    maxUsers: number;
    durationDays: number;
  } | null;
  pendingDowngrade?: boolean;
}
