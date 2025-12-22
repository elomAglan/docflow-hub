// src/services/profile.service.ts
import { authService } from "./authService";

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  createdAt: string; // ISO string
  avatar?: string;
  companyId?: string;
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

export interface UserType {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface ProfileResponse {
  user: UserProfile;
  organization: OrganizationProfile | null;
}

const API_URL = "http://localhost:3000";

export const profileService = {
  // Récupérer le profil
  getProfile: async (): Promise<ProfileResponse> => {
    const token = authService.getToken();
    if (!token) throw new Error("Token d'authentification manquant.");

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    // --- Utilisateur ---
    const userRes = await fetch(`${API_URL}/users/me`, { headers });
    if (!userRes.ok) {
      const err = await userRes.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la récupération du profil utilisateur");
    }
    const userResult: any = await userRes.json();

    const mappedUser: UserProfile = {
      id: userResult.id,
      name: userResult.name,
      role: userResult.role,
      email: userResult.email,
      avatar: userResult.avatar,
      companyId: userResult.companyId,
      createdAt: userResult.createdAt,
    };

    // --- Organisation ---
    let organization: OrganizationProfile | null = null;
    try {
      const orgRes = await fetch(`${API_URL}/companies/me`, { headers });
      if (orgRes.ok) {
        const orgResult: any = await orgRes.json();
        organization = {
          id: orgResult.id,
          name: orgResult.name,
          phone: orgResult.phone,
          plan: orgResult.plan,
          subscriptionStart: orgResult.subscriptionStart,
          subscriptionEnd: orgResult.subscriptionEnd,
          usersCount: orgResult.usersCount,
        };
      }
    } catch (err) {
      console.warn("Erreur récupération organisation", err);
    }

    return { user: mappedUser, organization };
  },

  // ⚡ Récupérer les utilisateurs de l'organisation
  getUsersByCompany: async (companyId: string): Promise<UserType[]> => {
    const token = authService.getToken();
    if (!token) throw new Error("Token d'authentification manquant.");

    const res = await fetch(`${API_URL}/users/company/${companyId}`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la récupération des utilisateurs");
    }

    const usersList: UserType[] = await res.json();
    return usersList;
  },

  // ⚡ Mettre à jour le profil de l'utilisateur courant
  updateProfile: async (data: { name: string }): Promise<UserProfile> => {
    const token = authService.getToken();
    if (!token) throw new Error("Token d'authentification manquant.");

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
      throw new Error(err.message || "Erreur lors de la mise à jour du profil");
    }

    const updatedUser = await res.json();
    return {
      id: updatedUser.id,
      name: updatedUser.name,
      role: updatedUser.role,
      email: updatedUser.email,
      avatar: updatedUser.avatar,
      createdAt: updatedUser.createdAt,
      companyId: updatedUser.companyId,
    };
  },

  // ⚡ Mettre à jour le nom de l'organisation
  updateOrganization: async (data: { name: string }): Promise<OrganizationProfile> => {
    const token = authService.getToken();
    if (!token) throw new Error("Token d'authentification manquant.");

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

    const updatedOrg = await res.json();

    return {
      id: updatedOrg.id,
      name: updatedOrg.name,
      phone: updatedOrg.phone,
      plan: updatedOrg.plan,
      subscriptionStart: updatedOrg.subscriptionStart,
      subscriptionEnd: updatedOrg.subscriptionEnd,
      usersCount: updatedOrg.usersCount,
    };
  },

  // ⚡ Changer le mot de passe de l'utilisateur courant
  changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<void> => {
    const token = authService.getToken();
    if (!token) throw new Error("Token d'authentification manquant.");

    const res = await fetch(`${API_URL}/users/me/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors du changement de mot de passe");
    }
  },
};
