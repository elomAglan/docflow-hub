export interface Plan {
  id: string;
  name: string;
  description?: string; // Toujours utile pour l'affichage UI
  storageLimit: number; // Stocké en octets (Bytes) dans la DB
  monthlyPrice: number;
  currency: string;
  maxUsers: number;
  maxDepartments: number; 
  durationDays: number; // 0 pour illimité, sinon nombre de jours
  
  // 🔹 Champs de métadonnées (générés par TypeORM)
  createdAt?: string;
  updatedAt?: string;
}