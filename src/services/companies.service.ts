// src/services/companies.service.ts

// ✅ Ajout de "export" pour que AddCompany.tsx puisse l'utiliser
export interface CreateCompanyData {
  companyName: string;
  plan: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  phone?: string; 
}

export interface Company {
  id: string;
  name: string;
  plan: any; 
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId?: string; 
}

export interface CreateCompanyResponse {
  company: Company;
  admin: Admin;
}

// ✅ URL en dur pour éviter l'erreur "process is not defined" dans le navigateur
const API_URL = "http://localhost:3000"; 

export const companiesService = {
  createCompany: async (data: CreateCompanyData): Promise<CreateCompanyResponse> => {
    const token = localStorage.getItem("token");
    
    const res = await fetch(`${API_URL}/companies`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!res.ok) {
      // ✅ Extraction intelligente du message d'erreur NestJS (string ou array)
      const errorMsg = Array.isArray(result.message) 
        ? result.message[0] 
        : result.message;
      throw new Error(errorMsg || "Erreur lors de la création de l'entreprise");
    }

    return result as CreateCompanyResponse;
  },
};