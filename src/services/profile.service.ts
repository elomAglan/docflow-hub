// src/services/profile.service.ts
import { authService } from "./authService";
import { Role } from "./users.service"; // On réutilise l'interface Role du usersService

export interface UserProfile {
  id: string;
  name: string;
  role: Role; // 🔹 Changé de string à Role (Objet)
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
  plan: 'basic' | 'pro' | 'enterprise' | string;
  subscriptionStart?: string;
  subscriptionEnd?: string;
  usersCount: number;
}

export interface ProfileResponse {
  user: UserProfile;
  organization: OrganizationProfile | null;
}

const API_URL = "http://localhost:3000";

export const profileService = {
  // 🔹 Récupérer le profil complet (Moi + Mon entreprise)
  getProfile: async (): Promise<ProfileResponse> => {
    const token = authService.getToken();
    if (!token) throw new Error("Token d'authentification manquant.");

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    // --- Récupération de l'utilisateur courant ---
    const userRes = await fetch(`${API_URL}/users/me`, { headers });
    if (!userRes.ok) {
      const err = await userRes.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la récupération du profil");
    }
    const userResult = await userRes.json();

    // Mapping propre pour s'assurer que le rôle est bien un objet
    const mappedUser: UserProfile = {
      id: userResult.id,
      name: userResult.name,
      role: userResult.role, // Objet { id, name, description, permissions }
      email: userResult.email,
      avatar: userResult.avatar,
      company: userResult.company, // Relation TypeORM vers l'entreprise
      createdAt: userResult.createdAt,
    };

    // --- Récupération de l'organisation ---
    let organization: OrganizationProfile | null = null;
    try {
      // On utilise /companies/me pour l'entreprise de l'utilisateur connecté
      const orgRes = await fetch(`${API_URL}/companies/me`, { headers });
      if (orgRes.ok) {
        const orgResult = await orgRes.json();
        organization = {
          id: orgResult.id,
          name: orgResult.name,
          phone: orgResult.phone,
          plan: orgResult.plan,
          subscriptionStart: orgResult.subscriptionStart,
          subscriptionEnd: orgResult.subscriptionEnd,
          usersCount: orgResult.usersCount || 0,
        };
      }
    } catch (err) {
      console.warn("L'utilisateur n'est rattaché à aucune organisation ou erreur API", err);
    }

    return { user: mappedUser, organization };
  },

  // ⚡ Mettre à jour le nom/profil de l'utilisateur
  updateProfile: async (data: { name: string; avatar?: string }): Promise<UserProfile> => {
    const token = authService.getToken();
    const res = await fetch(`${API_URL}/users/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la mise à jour");
    }

    return res.json();
  },

  // ⚡ Mettre à jour les infos de l'entreprise
  updateOrganization: async (data: { name?: string; phone?: string }): Promise<OrganizationProfile> => {
    const token = authService.getToken();
    const res = await fetch(`${API_URL}/companies/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la mise à jour de l'organisation");
    }

    return res.json();
  },

  // ⚡ Changer le mot de passe (Endpoint harmonisé avec usersService)
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const token = authService.getToken();
    const res = await fetch(`${API_URL}/users/change-password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Ancien mot de passe incorrect");
    }

    return res.json();
  },
};