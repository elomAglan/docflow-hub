export interface Company {
  id: string;
  name: string;
  phone?: string;
  plan: {
    id: string;
    name: string;
    storageLimit: number;
    monthlyPrice: number;
    maxUsers: number;
    durationDays: number;
  };
  subscriptionStart?: string; // ISO string
  subscriptionEnd?: string | null;
  isActive: boolean;
  usersCount?: number;
}
