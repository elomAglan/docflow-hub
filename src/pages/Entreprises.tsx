import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Building2, Plus, RefreshCw, Users, 
  FileText, HardDrive, ShieldCheck, ShieldAlert,
  Layers, Search
} from "lucide-react";

import { GlobalDashboardService } from "@/services/global-dashboard.service";
import { GlobalDashboardResponse } from "@/types/dashboard.types";
import { formatBytes } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function CompaniesManagement() {
  const navigate = useNavigate();
  const [data, setData] = useState<GlobalDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await GlobalDashboardService.getGlobalDashboard();
      setData(res);
    } catch (e: any) {
      setError("Erreur chargement données");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-white">
      <RefreshCw className="w-8 h-8 animate-spin text-slate-900" />
    </div>
  );

  const g = data?.global;
  const companies = data?.perCompany ?? [];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 bg-white min-h-screen text-slate-900">
      
      {/* HEADER SUPER ADMIN */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter flex items-center gap-3">
            Entreprises <Building2 className="text-slate-300 w-10 h-10" />
          </h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">
            Supervision du parc client & ressources
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={load}
            className="rounded-2xl border-2 border-slate-100 font-bold hover:bg-slate-50"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button 
            onClick={() => navigate("/add-company")}
            className="bg-slate-900 hover:bg-black text-white px-8 h-12 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-slate-200 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5 mr-2" /> Ajouter une entité
          </Button>
        </div>
      </div>

      {/* GLOBAL STATS GRID */}
      {g && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="p-6 border-none shadow-sm bg-slate-50 rounded-[2rem]">
            <div className="flex flex-col gap-4">
              <div className="p-3 w-fit bg-white text-slate-900 rounded-2xl shadow-sm">
                <Users size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Utilisateurs Actifs</p>
                <h4 className="text-3xl font-black text-slate-900">{g.activeUsers} <span className="text-sm text-slate-300">/ {g.totalUsers}</span></h4>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-none shadow-sm bg-slate-50 rounded-[2rem]">
            <div className="flex flex-col gap-4">
              <div className="p-3 w-fit bg-white text-slate-900 rounded-2xl shadow-sm">
                <Layers size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Organisations</p>
                <h4 className="text-3xl font-black text-slate-900">{g.activeCompanies} <span className="text-sm text-slate-300">sur {g.totalCompanies}</span></h4>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-none shadow-sm bg-slate-50 rounded-[2rem]">
            <div className="flex flex-col gap-4">
              <div className="p-3 w-fit bg-white text-slate-900 rounded-2xl shadow-sm">
                <FileText size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Documents Cloud</p>
                <h4 className="text-3xl font-black text-slate-900">{g.totalDocuments}</h4>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-none shadow-sm bg-slate-900 rounded-[2rem]">
            <div className="flex flex-col gap-4 text-white">
              <div className="p-3 w-fit bg-white/10 text-white rounded-2xl shadow-sm">
                <HardDrive size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Stockage Cumulé</p>
                <h4 className="text-3xl font-black">{formatBytes(g.totalStorageUsed)}</h4>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TABLE DES ENTREPRISES */}
      <div className="bg-white rounded-[2.5rem] border-2 border-slate-50 overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center">
          <h2 className="text-xl font-black uppercase tracking-tighter">Entités Souscription</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
            <input 
              type="text" 
              placeholder="Filtrer..." 
              className="pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-xs font-bold focus:ring-2 ring-slate-100 outline-none w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                <th className="px-8 py-6">Nom</th>
                <th className="px-8 py-6">Statut</th>
                <th className="px-8 py-6">Plan</th>
                <th className="px-8 py-6 text-center">Users</th>
                <th className="px-8 py-6">Stockage</th>
                <th className="px-8 py-6 text-right whitespace-nowrap">Fin d'abonnement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {companies.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/50 transition-colors group">
                 <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-tight">
                        {c.name}
                      </span>
                      <span className="text-[9px] font-mono text-slate-400 uppercase tracking-tight mt-0.5">
                        ID: {c.id}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <Badge variant={c.isActive ? "default" : "destructive"} className={`rounded-lg font-black text-[9px] px-2 py-1 ${c.isActive ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-red-500'}`}>
                      {c.isActive ? <ShieldCheck className="w-3 h-3 mr-1" /> : <ShieldAlert className="w-3 h-3 mr-1" />}
                      {c.isActive ? "ACTIF" : "SUSPENDU"}
                    </Badge>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">{c.plan}</span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className="font-black text-slate-900">{c.userCount}</span>
                  </td>
                  <td className="px-8 py-6 text-sm font-bold text-slate-600">
                    {formatBytes(c.storageUsed)}
                  </td>
                  <td className="px-8 py-6 text-right">
                    <span className="text-xs font-black text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl uppercase tracking-tighter">
                      {c.subscriptionEnd ? new Date(c.subscriptionEnd).toLocaleDateString() : "ILLIMITÉ"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}