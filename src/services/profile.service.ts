// src/services/profile.service.ts
import { authService } from "./authService";
import { Role } from "./users.service";

export interface UserProfile {
  id: string;
  name: string;
  role: Role; 
  email: string;
  createdAt: string; 
  avatar?: string;
  company?: {
    id: string;
    name: string;
  };
}

export interface OrganizationProfile {
  id: string;
  name: string;
  phone?: string;
  createdAt: string; // Doit correspondre au @CreateDateColumn() de ton entité NestJS
  plan: {
    id: string;
    name: string;
    features?: any; // trialDays supprimé
  };
  subscriptionStart?: string; 
  subscriptionEnd?: string;   
  usersCount: number;
}

export interface ProfileResponse {
  user: UserProfile;
  organization: OrganizationProfile | null;
}

const API_URL = "http://localhost:3000";

const getAuthHeaders = () => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${authService.getToken()}`,
});

export const profileService = {
  getProfile: async (): Promise<ProfileResponse> => {
    const headers = getAuthHeaders();

    const userRes = await fetch(`${API_URL}/users/me`, { headers });
    if (!userRes.ok) throw new Error("Erreur lors de la récupération du profil");
    const userResult = await userRes.json();

    let organization = null;
    try {
      const orgRes = await fetch(`${API_URL}/companies/me`, { headers });
      if (orgRes.ok) {
        organization = await orgRes.json();
        // 🔹 Supprime trialDays côté front si présent par erreur
        if (organization?.plan?.trialDays) delete organization.plan.trialDays;
      }
    } catch (e) {
      console.warn("Utilisateur sans organisation");
    }

    return { user: userResult, organization };
  },

  updateProfile: async (data: { name: string }): Promise<UserProfile> => {
    const res = await fetch(`${API_URL}/users/me`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Erreur mise à jour profil");
    }
    return res.json();
  },

  updateOrganization: async (data: { name?: string; phone?: string }): Promise<OrganizationProfile> => {
    const res = await fetch(`${API_URL}/companies/me`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Erreur mise à jour organisation");
    }
    const org = await res.json();
    if (org?.plan?.trialDays) delete org.plan.trialDays; // sécurité
    return org;
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    // ⚠️ Correction de l'URL : ajout de "/me" avant "/password"
    const res = await fetch(`${API_URL}/users/me/password`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ 
        currentPassword, // Doit être identique au nom dans ChangePasswordDto
        newPassword      // Doit être identique au nom dans ChangePasswordDto
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      // NestJS renvoie souvent les erreurs de validation dans un tableau "message"
      const msg = Array.isArray(err.message) ? err.message[0] : err.message;
      
      // Si l'erreur est "property currentPassword should not exist", 
      // c'est que le backend a reçu la requête sur une autre route qui n'attend pas ce DTO.
      throw new Error(msg || "Erreur lors du changement de mot de passe");
    }
    
    return res.json();
  }
};
