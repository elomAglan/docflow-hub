import { api, unwrap } from "@/lib/api";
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
    features?: unknown;
  };
  subscriptionStart?: string; 
  subscriptionEnd?: string;   
  usersCount: number;
}

export interface ProfileResponse {
  user: UserProfile;
  organization: OrganizationProfile | null;
}

/** Retire le champ interne trialDays du plan avant affichage. */
function withoutTrialDays(org: OrganizationProfile): OrganizationProfile {
  const plan = org?.plan as (OrganizationProfile["plan"] & { trialDays?: unknown }) | undefined;
  if (plan && "trialDays" in plan) delete plan.trialDays;
  return org;
}

export const profileService = {
  /** Profil de l'utilisateur et, s'il en a une, son organisation. */
  getProfile: async (): Promise<ProfileResponse> => {
    const user = await api.get<UserProfile>("/users/me").then(unwrap);

    let organization: OrganizationProfile | null = null;
    try {
      organization = withoutTrialDays(await api.get<OrganizationProfile>("/companies/me").then(unwrap));
    } catch {
      // Utilisateur sans organisation (ex. Super Admin)
    }
    return { user, organization };
  },

  updateProfile: (data: { name: string }): Promise<UserProfile> =>
    api.patch<UserProfile>("/users/me", data).then(unwrap),

  /** Le champ « file » correspond au FileInterceptor du backend. */
  uploadAvatar: (file: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post<{ avatarUrl: string }>("/users/profile/avatar", formData).then(unwrap);
  },

  updateOrganization: async (data: { name?: string; phone?: string }): Promise<OrganizationProfile> =>
    withoutTrialDays(await api.patch<OrganizationProfile>("/companies/me", data).then(unwrap)),

  changePassword: (currentPassword: string, newPassword: string): Promise<{ message: string }> =>
    api.patch<{ message: string }>("/users/me/password", { currentPassword, newPassword }).then(unwrap),
};
