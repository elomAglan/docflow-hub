import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Building2, Search, Plus, MoreVertical, 
  ShieldCheck, ShieldAlert, Users, HardDrive, 
  MapPin, Phone, Globe, ExternalLink, Info, X
} from "lucide-react";

import { companiesService, Company } from "@/services/companies.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

/* =====================================================
    HELPERS DE CALCUL & FORMATTAGE
===================================================== */

const formatStorage = (bytes: number | undefined | null): string => {
  const val = bytes ?? 0;
  if (val === 0) return '0 MB';
  if (val >= 1073741824) return (val / 1073741824).toFixed(1) + ' GB';
  if (val >= 1048576) return (val / 1048576).toFixed(1) + ' MB';
  return (val / 1024).toFixed(1) + ' KB';
};

const storagePercent = (used: number | undefined, limit: number | undefined): number => {
  const u = used ?? 0;
  const l = limit ?? 0;
  if (l <= 0) return 0; 
  return Math.min(100, Math.round((u / l) * 100));
};

/* =====================================================
    COMPOSANT PRINCIPAL
===================================================== */

export default function CompaniesManagement() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  
  // État pour le Modal de détails
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  useEffect(() => { loadCompanies(); }, []);

  const loadCompanies = async () => {
    try {
      setLoading(true);
      const data = await companiesService.getAllCompanies();
      setCompanies(data || []);
    } catch (error: any) {
      toast.error("Erreur lors du chargement des entreprises");
    } finally {
      setLoading(false);
    }
  };

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.city?.toLowerCase().includes(search.toLowerCase()) ?? false);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? c.isActive : !c.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [companies, search, statusFilter]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-white min-h-screen">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            Gestion des Entreprises <Building2 className="text-slate-400 w-8 h-8" />
          </h1>
          <p className="text-slate-500 mt-1">Supervisez les ressources et abonnements des organisations.</p>
        </div>
        <Button 
          onClick={() => navigate("/add-company")}
          className="bg-blue-600 hover:bg-blue-700 shadow-md gap-2 h-11 px-6 rounded-xl"
        >
          <Plus className="w-5 h-5" /> Nouvelle Entreprise
        </Button>
      </div>

      {/* BARRE DE RECHERCHE & FILTRES */}
      <div className="flex flex-col sm:flex-row gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Rechercher par nom ou ville..."
            className="pl-10 h-11 bg-white border-slate-200 rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200">
          {(["all", "active", "inactive"] as const).map((f) => (
            <Button
              key={f}
              variant={statusFilter === f ? "secondary" : "ghost"}
              onClick={() => setStatusFilter(f)}
              size="sm"
              className={`rounded-lg px-4 ${statusFilter === f ? "bg-slate-100 font-semibold" : ""}`}
            >
              {f === "all" ? "Tous" : f === "active" ? "Actifs" : "Inactifs"}
            </Button>
          ))}
        </div>
      </div>

      {/* TABLEAU DES ENTREPRISES */}
      <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm bg-white">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
              <th className="px-6 py-4">Organisation</th>
              <th className="px-6 py-4">Statut & Offre</th>
              <th className="px-6 py-4">Ressources</th>
              <th className="px-6 py-4">Localisation</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              [...Array(3)].map((_, i) => (
                <tr key={i} className="animate-pulse"><td colSpan={5} className="px-6 py-12 bg-slate-50/20" /></tr>
              ))
            ) : filteredCompanies.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-20 text-center text-slate-400 italic">Aucune entreprise trouvée</td></tr>
            ) : (
              filteredCompanies.map((company) => {
                const usedPct = storagePercent(company.storageUsed, company.plan?.storageLimit);
                const userCount = company.usersCount ?? (company as any).users?.length ?? 0;

                return (
                  <tr key={company.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 font-bold group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                          {company.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 leading-tight">{company.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-tighter">ID: {company.id.split('-')[0]}</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1.5">
                        <Badge variant={company.isActive ? "default" : "destructive"} className="w-fit text-[9px] h-5 px-2">
                          {company.isActive ? <ShieldCheck className="w-3 h-3 mr-1" /> : <ShieldAlert className="w-3 h-3 mr-1" />}
                          {company.isActive ? "ACTIF" : "SUSPENDU"}
                        </Badge>
                        <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                          {company.plan?.name ?? 'Plan Basic'}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <Users className="w-3.5 h-3.5 text-blue-500" />
                          {userCount} {userCount > 1 ? 'utilisateurs' : 'utilisateur'}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <HardDrive className="w-3 h-3" />
                          {formatStorage(company.storageUsed)} / {formatStorage(company.plan?.storageLimit)}
                        </div>
                        <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all ${usedPct > 85 ? 'bg-red-500' : 'bg-blue-500'}`} 
                            style={{ width: `${usedPct}%` }} 
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {company.city || 'N/A'}
                        </span>
                        <span className="text-xs text-slate-400">{company.phonePrimary || '-'}</span>
                      </div>
                    </td>

                    <td className="px-6 py-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="hover:bg-slate-200 rounded-full w-9 h-9">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl p-2">
                          <DropdownMenuLabel className="text-xs text-slate-400 font-normal px-2">Options</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => setSelectedCompany(company)} className="gap-3 cursor-pointer rounded-lg py-2.5">
                            <Info className="w-4 h-4 text-blue-500" /> Détails complets
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-3 cursor-pointer rounded-lg py-2.5">
                            <ExternalLink className="w-4 h-4 text-slate-400" /> Accéder à l'espace
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className={`gap-3 cursor-pointer rounded-lg py-2.5 font-medium ${company.isActive ? 'text-red-600' : 'text-green-600'}`}>
                            {company.isActive ? "Désactiver l'entreprise" : "Réactiver l'entreprise"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* =====================================================
          MODAL DE DÉTAILS
      ===================================================== */}
      <Dialog open={!!selectedCompany} onOpenChange={() => setSelectedCompany(null)}>
        <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-slate-900 p-6 text-white relative">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-blue-400" />
                </div>
                {selectedCompany?.name}
              </DialogTitle>
              <DialogDescription className="text-slate-400 italic">Informations détaillées de l'organisation</DialogDescription>
            </DialogHeader>
          </div>
          
          <div className="p-6 space-y-6 bg-white">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Stockage total</p>
                <p className="text-lg font-bold text-slate-900">{formatStorage(selectedCompany?.storageUsed)}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Quota Max</p>
                <p className="text-lg font-bold text-slate-900">{formatStorage(selectedCompany?.plan?.storageLimit)}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm py-2 border-b border-slate-50">
                <span className="text-slate-500 flex items-center gap-2"><MapPin className="w-4 h-4" /> Ville</span>
                <span className="font-semibold text-slate-900">{selectedCompany?.city}</span>
              </div>
              <div className="flex items-center justify-between text-sm py-2 border-b border-slate-50">
                <span className="text-slate-500 flex items-center gap-2"><Phone className="w-4 h-4" /> Contact</span>
                <span className="font-semibold text-slate-900">{selectedCompany?.phonePrimary}</span>
              </div>
              <div className="flex items-center justify-between text-sm py-2 border-b border-slate-50">
                <span className="text-slate-500 flex items-center gap-2"><Globe className="w-4 h-4" /> Plan</span>
                <Badge variant="outline" className="border-blue-200 text-blue-600">{selectedCompany?.plan?.name}</Badge>
              </div>
            </div>

            <Button onClick={() => setSelectedCompany(null)} className="w-full bg-slate-900 hover:bg-black h-11 rounded-xl">
              Fermer les détails
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}