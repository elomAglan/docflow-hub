import axios from "axios";
import { DashboardResponse } from "../types/dashboard.types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export const DashboardService = {
  async getCompanyDashboard(companyId: string): Promise<DashboardResponse> {
    if (!companyId) throw new Error("companyId manquant");

    try {
      const res = await axios.get<DashboardResponse>(
        `${API_BASE}/stats/company/${companyId}`,
        { headers: authHeader() }
      );

      const stats = res.data.stats;

      stats.storageRemaining =
        stats.storageLimit !== null
          ? Math.max(stats.storageLimit - stats.storageUsed, 0)
          : null;

      return { ...res.data, stats };
    } catch (err: any) {
      console.error("CompanyDashboard error:", err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },
};