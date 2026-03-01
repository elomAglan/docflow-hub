import axios from "axios";
import { GlobalDashboardResponse } from "../types/dashboard.types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export const GlobalDashboardService = {
  async getGlobalDashboard(): Promise<GlobalDashboardResponse> {
    try {
      const res = await axios.get<GlobalDashboardResponse>(
        `${API_BASE}/stats/global`,
        { headers: authHeader() }
      );

      return res.data;
    } catch (err: any) {
      console.error("GlobalDashboard error:", err.response?.data || err.message);
      throw new Error(err.response?.data?.message || err.message);
    }
  },
};