import { useEffect, useState } from 'react';
import type { LucideIcon } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatsCard } from '@/components/stats/StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FileText,
  Upload,
  HardDrive,
  Users,
  Clock,
  Download,
  UserPlus,
  UserMinus,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardService, DashboardResponse } from '@/services/Dashboard.service';
import { AuditService, AuditLog } from '@/services/audit.service';
import { authService } from '@/services/authService';
import { cn } from "@/lib/utils";

const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes) return '0 Octets';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go', 'To'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

const ACTION_LABELS: Record<string, string> = {
  CREATE: "Création",
  UPDATE: "Modification",
  DELETE: "Suppression",
  DOWNLOAD: "Téléchargement",
  VIEW: "Consultation",
  LOGIN: "Connexion",
  ARCHIVE: "Archivage",
  RESTORE: "Restauration",
  PERMANENT_DELETE: "Suppression définitive",
  ADD_MEMBER: "Membre ajouté",
  REMOVE_MEMBER: "Membre retiré",
  ASSIGN_MANAGER: "Manager nommé",
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [recentActivity, setRecentActivity] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const user = authService.getUser();
  const companyId = user?.company?.id;

  const getActionBadge = (action: string, archived?: boolean) => {
    if (archived) return <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 text-slate-500 uppercase tracking-wider">Archivé</span>;

    const styles: Record<string, string> = {
      CREATE: 'bg-slate-900 text-white',
      DELETE: 'bg-rose-50 text-rose-600',
      DOWNLOAD: 'bg-blue-50 text-blue-600',
      LOGIN: 'bg-emerald-50 text-emerald-600',
    };

    return (
      <span className={cn("px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider", styles[action] || 'bg-slate-100 text-slate-600')}>
        {ACTION_LABELS[action] || action}
      </span>
    );
  };

  useEffect(() => {
    if (!companyId) return;
    async function fetchData() {
      try {
        const [dashboard, activity] = await Promise.all([
          DashboardService.getCompanyDashboard(companyId),
          AuditService.getAll({ page: 1, limit: 5 })
        ]);
        setDashboardData(dashboard);
        setRecentActivity(activity.data);
      } catch (err) {
        console.error('Dashboard Error', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [companyId]);

  // --- ÉTAT DE CHARGEMENT SKELETON ---
  if (loading) {
    return (
      <div className="p-8 space-y-10 max-w-[1600px] mx-auto animate-pulse">
        <div className="flex justify-between items-center">
          <div className="space-y-3">
            <div className="h-8 w-48 bg-slate-200 rounded-xl" />
            <div className="h-4 w-64 bg-slate-100 rounded-lg" />
          </div>
          <div className="h-11 w-48 bg-slate-200 rounded-xl" />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl shadow-sm border border-slate-100" />
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 h-96 bg-white rounded-2xl shadow-sm border border-slate-100" />
          <div className="lg:col-span-5 h-96 bg-white rounded-2xl shadow-sm border border-slate-100" />
        </div>
      </div>
    );
  }

  if (!dashboardData) return (
    <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
        <div className="p-4 bg-rose-50 rounded-2xl mb-4">
            <ShieldCheck className="w-8 h-8 text-rose-500" />
        </div>
        <p className="text-slate-600 font-bold">Impossible de charger les statistiques.</p>
        <Button variant="link" onClick={() => window.location.reload()}>Réessayer</Button>
    </div>
  );

  const { stats, recentDocuments } = dashboardData;
  const storagePercentage = stats.storageLimit ? Math.min((stats.storageUsed / stats.storageLimit) * 100, 100) : 0;

  return (
    <div className="p-8 space-y-10 max-w-[1600px] mx-auto">
      <PageHeader
        title="Dashboard"
        description="Statistiques globales et flux documentaire."
        actions={
          <Button onClick={() => navigate('/upload')} className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl px-6 h-11 font-bold transition-all shadow-lg shadow-slate-200">
            <Upload className="w-4 h-4 mr-2" /> Nouveau Document
          </Button>
        }
      />

      {/* STATS GRID */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Documents" value={stats.totalDocuments} icon={FileText} className="border-none shadow-sm bg-white" />
        <StatsCard title="Uploads (24h)" value={stats.recentUploads} icon={ArrowUpRight} className="border-none shadow-sm bg-white" />
        
        <Card className="border-none shadow-sm bg-white overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-[11px] font-black uppercase tracking-[0.1em] text-slate-400 flex items-center justify-between">
              Stockage utilisé <HardDrive className="h-4 w-4 text-slate-300" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">{formatBytes(stats.storageUsed)}</div>
            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">
              Limite : {stats.storageLimit ? formatBytes(stats.storageLimit) : 'Illimité'}
            </p>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mt-4 overflow-hidden">
              <div 
                className={cn("h-full transition-all duration-700", storagePercentage > 90 ? 'bg-rose-500' : 'bg-slate-900')}
                style={{ width: `${storagePercentage}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <StatsCard title="Utilisateurs" value={stats.activeUsers} icon={Users} className="border-none shadow-sm bg-white" />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* DOCUMENTS RECENTS */}
        <Card className="lg:col-span-7 border-none shadow-sm bg-white rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-50 px-6 py-5">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-900">Derniers ajouts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-50">
              {recentDocuments.map((doc) => (
                <div key={doc.id} onClick={() => navigate('/documents')} className="group flex items-center gap-4 px-6 py-4 cursor-pointer hover:bg-slate-50/50 transition-all">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center group-hover:bg-white group-hover:shadow-sm transition-all">
                    <FileText className="w-5 h-5 text-slate-400 group-hover:text-slate-900" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 text-sm truncate group-hover:text-slate-900">{doc.originalName || doc.filename}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">
                      {new Date(doc.createdAt).toLocaleDateString('fr-FR')} • {formatBytes(doc.size)}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
            <div className="p-4 bg-slate-50/30">
              <Button variant="ghost" className="w-full text-[11px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900" onClick={() => navigate('/documents')}>Accéder aux dossiers</Button>
            </div>
          </CardContent>
        </Card>

        {/* ACTIVITE RECENTE */}
        <Card className="lg:col-span-5 border-none shadow-sm bg-white rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-50 px-6 py-5">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-900">Journal d'activité</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="relative space-y-6 before:absolute before:inset-0 before:ml-4 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-slate-100 before:via-slate-50 before:to-transparent">
              {recentActivity.map((event) => {
                const IconMap: Record<string, LucideIcon> = {
                  CREATE: FileText,
                  DOWNLOAD: Download,
                  ADD_MEMBER: UserPlus,
                  REMOVE_MEMBER: UserMinus,
                  ASSIGN_MANAGER: ShieldCheck,
                  LOGIN: Users,
                };
                const Icon = IconMap[event.action] || Clock;

                return (
                  <div key={event.id} className="relative flex gap-4 items-start pl-8">
                    <div className="absolute left-0 w-8 h-8 rounded-full bg-white border-2 border-slate-100 flex items-center justify-center z-10 shadow-sm">
                      <Icon className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <div className="flex-1 min-w-0 bg-slate-50/50 p-3 rounded-xl border border-slate-100/50">
                      <p className="text-[13px] font-bold text-slate-900">{event.userName}</p>
                      <p className="text-[11px] text-slate-500 truncate font-medium mt-0.5">
                        {event.documentName || event.departmentName || "Opération système"}
                      </p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-[10px] font-bold text-slate-400 italic">{new Date(event.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                        {getActionBadge(event.action, event.archived)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button variant="ghost" className="w-full mt-8 text-[11px] font-black uppercase tracking-widest text-slate-500" onClick={() => navigate('/audit')}>Audit complet</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}