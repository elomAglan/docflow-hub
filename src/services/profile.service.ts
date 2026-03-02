// src/services/profile.service.ts
import { authService } from "./authService";
import { Role } from "./users.service";

export interface UserProfile {
  id: string;
  name: string;
  role: Role; 
  email: string;
  createdAt: string; 
  avatarUrl?: string; // Nom corrigé pour correspondre à ton entité NestJS
  company?: {
    id: string;
    name: string;
  };
}

export interface OrganizationProfile {
  id: string;
  name: string;
  phone?: string;
  createdAt: string;
  plan: {
    id: string;
    name: string;
    features?: any;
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

const getAuthHeaders = (isMultipart = false) => {
  const headers: Record<string, string> = {
    "Authorization": `Bearer ${authService.getToken()}`,
  };
  if (!isMultipart) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
};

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

  // 🔹 NOUVELLE MÉTHODE : Upload de la photo de profil
  uploadAvatar: async (file: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append("file", file); // "file" correspond au nom dans FileInterceptor sur NestJS

    const res = await fetch(`${API_URL}/users/profile/avatar`, {
      method: "POST",
      headers: getAuthHeaders(true), // true pour ne pas forcer le JSON
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Erreur lors de l'upload de l'avatar");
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
    if (org?.plan?.trialDays) delete org.plan.trialDays;
    return org;
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/users/me/password`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ 
        currentPassword,
        newPassword
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      const msg = Array.isArray(err.message) ? err.message[0] : err.message;
      throw new Error(msg || "Erreur lors du changement de mot de passe");
    }
    
    return res.json();
  }
};