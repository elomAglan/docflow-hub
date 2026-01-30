export interface Plan {
  id: string;
  name: string;
  storageLimit: number;
  monthlyPrice: number;
  currency: string;
  maxUsers: number;
  maxDepartments: number; // 👈 Ajoute cette ligne
  durationDays: number;
}