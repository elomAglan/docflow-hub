import { api } from "@/lib/api";
import { GlobalDashboardResponse } from "../types/dashboard.types";



export const GlobalDashboardService = {
  async getGlobalDashboard(): Promise<GlobalDashboardResponse> {
    const res = await api.get<GlobalDashboardResponse>("/stats/global");
    return res.data;
  },
};