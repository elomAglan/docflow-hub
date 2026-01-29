// src/types/plan.ts
export interface Plan {
  id: string;
  name: string;           // ex: 'basic', 'pro', 'enterprise'
  storageLimit: number;   // en octets
  monthlyPrice: number;   // prix mensuel en FCFA ou autre devise
  maxUsers: number;       // nombre maximum d'utilisateurs
  durationDays: number;   // durée du plan en jours (0 ou null = illimité)
}
