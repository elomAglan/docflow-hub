// src/services/companies.service.ts

interface CreateCompanyData {
  companyName: string;
  plan: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

interface Company {
  id: string;
  name: string;
  plan: string;
}

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId: string;
}

interface CreateCompanyResponse {
  company: Company;
  admin: Admin;
}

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
      throw new Error(result.message || "Erreur lors de la création de l'entreprise");
    }

    return result;
  },
};
