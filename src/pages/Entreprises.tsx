import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2, Search, Plus, MoreVertical,
  ShieldCheck, ShieldAlert, Users, HardDrive,
  MapPin, Phone, Globe, ExternalLink, Info,
  TrendingUp, Activity, RefreshCw, ChevronUp,
  ChevronDown, Calendar, AlertTriangle
} from "lucide-react";
import { companiesService, Company } from "@/services/companies.service";
import { DashboardService } from "@/services/Dashboard.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

/* ─── HELPERS ─────────────────────────────────────────────── */

const fmt = (bytes?: number | null): string => {
  const v = bytes ?? 0;
  if (v >= 1073741824) return (v / 1073741824).toFixed(1) + " GB";
  if (v >= 1048576)    return (v / 1048576).toFixed(1) + " MB";
  if (v >= 1024)       return (v / 1024).toFixed(1) + " KB";
  if (v === 0)         return "0 MB";
  return v + " B";
};

const pct = (used = 0, limit = 0) =>
  limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("fr-FR") : "Illimité";

const daysLeft = (end?: string | null): number | null => {
  if (!end) return null;
  const diff = new Date(end).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
};

/* ─── SUB-COMPONENTS ─────────────────────────────────────── */

const Kpi = ({
  label, value, sub, icon: Icon, color,
}: { label: string; value: string | number; sub?: string; icon: any; color: string }) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className={`absolute inset-y-0 left-0 w-1 rounded-l-2xl ${color}`} />
    <div className="flex items-start justify-between pl-2">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
        <p className="mt-1 text-3xl font-black tabular-nums text-slate-900">{value}</p>
        {sub && <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>}
      </div>
      <div className={`rounded-xl p-2.5 ${color.replace("bg-", "bg-").replace("-500", "-50")}`}>
        <Icon className={`h-5 w-5 ${color.replace("bg-", "text-")}`} />
      </div>
    </div>
  </div>
);

const StorageBar = ({ used, limit }: { used?: number; limit?: number }) => {
  const p = pct(used, limit);
  const bar = p > 85 ? "bg-red-500" : p > 60 ? "bg-amber-400" : "bg-emerald-500";
  return (
    <div className="space-y-1 min-w-[140px]">
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>{fmt(used)}</span>
        <span className={p > 85 ? "text-red-500 font-bold" : ""}>{p}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${bar}`}
          style={{ width: `${p}%` }}
        />
      </div>
      <p className="text-[10px] text-slate-400">/ {fmt(limit)}</p>
    </div>
  );
};

const SortBtn = ({
  field, current, dir, onClick, children,
}: {
  field: string; current: string; dir: "asc" | "desc";
  onClick: () => void; children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className="flex items-center gap-1 hover:text-slate-800 transition-colors"
  >
    {children}
    {current === field
      ? dir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
      : <span className="w-3 h-3" />}
  </button>
);

/* ─── MAIN ────────────────────────────────────────────────── */

export default function CompaniesManagement() {
  const navigate = useNavigate();
  const [companies, setCompanies]       = useState<Company[]>([]);
  const [globalStats, setGlobalStats]   = useState<any>(null);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sortField, setSortField]       = useState<string>("name");
  const [sortDir, setSortDir]           = useState<"asc" | "desc">("asc");
  const [selected, setSelected]         = useState<Company | null>(null);

  useEffect(() => { load(); }, []);

  const load = async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    try {
      const [data, global] = await Promise.all([
        companiesService.getAllCompanies(),
        DashboardService.getGlobalDashboard().catch(() => null),
      ]);
      setCompanies(data || []);
      setGlobalStats(global);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const toggleSort = (field: string) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const list = companies.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(q) || (c.city?.toLowerCase().includes(q) ?? false);
      const matchStatus = statusFilter === "all" || (statusFilter === "active" ? c.isActive : !c.isActive);
      return matchSearch && matchStatus;
    });
    return [...list].sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1;
      if (sortField === "name") return mul * a.name.localeCompare(b.name);
      if (sortField === "users") return mul * ((a.usersCount ?? 0) - (b.usersCount ?? 0));
      if (sortField === "storage") return mul * ((a.storageUsed ?? 0) - (b.storageUsed ?? 0));
      if (sortField === "expiry") {
        const da = a.subscriptionEnd ? new Date(a.subscriptionEnd).getTime() : Infinity;
        const db = b.subscriptionEnd ? new Date(b.subscriptionEnd).getTime() : Infinity;
        return mul * (da - db);
      }
      return 0;
    });
  }, [companies, search, statusFilter, sortField, sortDir]);

  const g = globalStats?.global;

  // Entreprises dont l'abo expire dans < 14 jours
  const expiringSoon = companies.filter(c => {
    const d = daysLeft(c.subscriptionEnd);
    return c.isActive && d !== null && d <= 14 && d >= 0;
  });

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 md:px-10">

      {/* ── HEADER ─────────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">
            Entreprises
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {g
              ? `${g.activeCompanies} actives · ${g.totalCompanies} au total`
              : "Vue d'ensemble des organisations"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            className="rounded-xl h-10 w-10"
            onClick={() => load(true)}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
          <Button
            onClick={() => navigate("/add-company")}
            className="gap-2 rounded-xl bg-slate-900 px-5 h-10 hover:bg-slate-700 shadow"
          >
            <Plus className="w-4 h-4" /> Nouvelle entreprise
          </Button>
        </div>
      </div>

      {/* ── ALERTE EXPIRATIONS ─────────────────────────────── */}
      {expiringSoon.length > 0 && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
          <span>
            <strong>{expiringSoon.length} abonnement{expiringSoon.length > 1 ? "s" : ""}</strong> expire{expiringSoon.length > 1 ? "nt" : ""} dans moins de 14 jours :{" "}
            {expiringSoon.map(c => c.name).join(", ")}
          </span>
        </div>
      )}

      {/* ── KPI GLOBAUX ────────────────────────────────────── */}
      {g && (
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label="Entreprises" value={g.totalCompanies} sub={`${g.activeCompanies} actives`} icon={Building2} color="bg-blue-500" />
          <Kpi label="Utilisateurs" value={g.activeUsers.toLocaleString()} sub={`${g.totalUsers} total`} icon={Users} color="bg-violet-500" />
          <Kpi label="Documents" value={g.totalDocuments.toLocaleString()} sub={`+${g.recentUploads} cette semaine`} icon={Activity} color="bg-emerald-500" />
          <Kpi label="Stockage total" value={fmt(g.totalStorageUsed)} icon={HardDrive} color="bg-amber-500" />
        </div>
      )}

      {/* ── FILTERS ────────────────────────────────────────── */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Rechercher par nom ou ville…"
            className="h-11 rounded-xl border-slate-200 bg-white pl-10 shadow-sm"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(["all", "active", "inactive"] as const).map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
                statusFilter === f ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-slate-800"
              }`}
            >
              {f === "all" ? "Tous" : f === "active" ? "Actifs" : "Inactifs"}
            </button>
          ))}
        </div>
      </div>

      {/* ── TABLE ──────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              <th className="px-6 py-4">
                <SortBtn field="name" current={sortField} dir={sortDir} onClick={() => toggleSort("name")}>Organisation</SortBtn>
              </th>
              <th className="px-6 py-4">Statut & Plan</th>
              <th className="px-6 py-4">
                <SortBtn field="users" current={sortField} dir={sortDir} onClick={() => toggleSort("users")}>Utilisateurs</SortBtn>
              </th>
              <th className="px-6 py-4">
                <SortBtn field="storage" current={sortField} dir={sortDir} onClick={() => toggleSort("storage")}>Stockage</SortBtn>
              </th>
              <th className="px-6 py-4">
                <SortBtn field="expiry" current={sortField} dir={sortDir} onClick={() => toggleSort("expiry")}>Expiration</SortBtn>
              </th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              [...Array(4)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={6} className="px-6 py-6">
                    <div className="h-4 w-2/3 rounded bg-slate-100" />
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-20 text-center text-sm italic text-slate-400">
                  Aucune entreprise trouvée
                </td>
              </tr>
            ) : (
              filtered.map(company => {
                const userCount = company.usersCount ?? (company as any).users?.length ?? 0;
                const days = daysLeft(company.subscriptionEnd);
                const expWarning = days !== null && days <= 14;

                return (
                  <tr key={company.id} className="group transition-colors hover:bg-slate-50/70">

                    {/* Org */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-black text-slate-600 transition-all group-hover:bg-slate-900 group-hover:text-white">
                          {company.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 leading-tight">{company.name}</p>
                          <p className="font-mono text-[10px] text-slate-400 mt-0.5">{company.id.split("-")[0].toUpperCase()}</p>
                        </div>
                      </div>
                    </td>

                    {/* Statut */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                        <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                          company.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                        }`}>
                          {company.isActive ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                          {company.isActive ? "Actif" : "Suspendu"}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{company.plan?.name ?? "—"}</span>
                      </div>
                    </td>

                    {/* Utilisateurs */}
                    <td className="px-6 py-4">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-lg font-black text-slate-900">{userCount}</span>
                        <span className="text-xs text-slate-400">/ {company.plan?.maxUsers ?? "?"}</span>
                      </div>
                      <div className="mt-1 h-1 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full bg-violet-400 rounded-full"
                          style={{ width: `${pct(userCount, company.plan?.maxUsers)}%` }}
                        />
                      </div>
                    </td>

                    {/* Stockage */}
                    <td className="px-6 py-4">
                      <StorageBar used={company.storageUsed} limit={company.plan?.storageLimit} />
                    </td>

                    {/* Expiration */}
                    <td className="px-6 py-4">
                      {company.subscriptionEnd ? (
                        <div>
                          <p className={`text-sm font-semibold ${expWarning ? "text-amber-600" : "text-slate-700"}`}>
                            {fmtDate(company.subscriptionEnd)}
                          </p>
                          {days !== null && (
                            <p className={`text-[10px] mt-0.5 ${expWarning ? "text-amber-500 font-bold" : "text-slate-400"}`}>
                              {days > 0 ? `J-${days}` : "Expiré"}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-600">
                          Illimité
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-slate-200">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 rounded-xl p-1.5 shadow-xl">
                          <DropdownMenuLabel className="px-2 text-[10px] text-slate-400">Options</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => setSelected(company)} className="cursor-pointer gap-2 rounded-lg py-2">
                            <Info className="h-4 w-4 text-blue-500" /> Détails complets
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg py-2">
                            <ExternalLink className="h-4 w-4 text-slate-400" /> Accéder à l'espace
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer gap-2 rounded-lg py-2">
                            <TrendingUp className="h-4 w-4 text-violet-500" /> Changer de plan
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className={`cursor-pointer gap-2 rounded-lg py-2 font-medium ${
                            company.isActive ? "text-red-600" : "text-emerald-600"
                          }`}>
                            {company.isActive ? "Suspendre" : "Réactiver"}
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

        {!loading && filtered.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-3 text-xs text-slate-400">
            {filtered.length} entreprise{filtered.length > 1 ? "s" : ""} affichée{filtered.length > 1 ? "s" : ""}
            {filtered.length !== companies.length && ` sur ${companies.length}`}
          </div>
        )}
      </div>

      {/* ── MODAL DÉTAILS ──────────────────────────────────── */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg overflow-hidden rounded-2xl border-none p-0 shadow-2xl">

          <div className="bg-slate-900 px-6 py-5 text-white">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-lg font-black">
                  {selected?.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <DialogTitle className="text-xl font-black">{selected?.name}</DialogTitle>
                  <DialogDescription className="text-slate-400 text-xs mt-0.5">
                    {selected?.companyType} · {selected?.country}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>

          <div className="bg-white p-6 space-y-5">

            {/* Statut */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Statut</span>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                selected?.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
              }`}>
                {selected?.isActive ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                {selected?.isActive ? "Actif" : "Suspendu"}
              </span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Plan", value: selected?.plan?.name ?? "—" },
                { label: "Utilisateurs", value: `${selected?.usersCount ?? "—"} / ${selected?.plan?.maxUsers ?? "?"}` },
                { label: "Documents", value: "—" },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
                  <p className="mt-1 text-sm font-black text-slate-900">{value}</p>
                </div>
              ))}
            </div>

            {/* Stockage */}
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Stockage</p>
              <StorageBar used={selected?.storageUsed} limit={selected?.plan?.storageLimit} />
            </div>

            {/* Infos */}
            <div className="divide-y divide-slate-50 rounded-xl border border-slate-100 overflow-hidden">
              {[
                { icon: MapPin,    label: "Localisation", value: `${selected?.city ?? "—"}, ${selected?.country ?? ""}` },
                { icon: Phone,     label: "Téléphone",    value: selected?.phonePrimary ?? "—" },
                { icon: Calendar,  label: "Expiration",   value: fmtDate(selected?.subscriptionEnd) },
                { icon: Globe,     label: "Type",         value: selected?.companyType ?? "—" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-slate-400">
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </span>
                  <span className="font-semibold text-slate-800">{value}</span>
                </div>
              ))}
            </div>

            {/* Actions rapides */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className={`flex-1 rounded-xl text-sm ${
                  selected?.isActive
                    ? "border-red-200 text-red-600 hover:bg-red-50"
                    : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                }`}
              >
                {selected?.isActive ? "Suspendre" : "Réactiver"}
              </Button>
              <Button
                onClick={() => setSelected(null)}
                className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-700"
              >
                Fermer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}