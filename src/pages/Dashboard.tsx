import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardService, DashboardResponse } from '@/services/Dashboard.service';
import { AuditService, AuditLog, AuditAction } from '@/services/audit.service';
import { authService } from '@/services/authService';

/* =====================================================
    UTILS & TRADUCTIONS
===================================================== */
const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes) return '0 Octets';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go', 'To', 'Po'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

// 🔹 Dictionnaire pour transformer l'Enum en texte lisible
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

  /* =====================================================
      BADGES ACTIONS (COULEURS)
  ===================================================== */
  const getActionBadge = (action: string, archived?: boolean) => {
    if (archived) {
      return <span className="px-2 py-0.5 text-[10px] font-medium rounded bg-gray-200 text-gray-800">Archivé</span>;
    }

    const map: Record<string, string> = {
      CREATE: 'bg-green-100 text-green-700',
      UPDATE: 'bg-blue-100 text-blue-700',
      DELETE: 'bg-red-100 text-red-700',
      DOWNLOAD: 'bg-purple-100 text-purple-700',
      LOGIN: 'bg-yellow-100 text-yellow-700',
      ADD_MEMBER: 'bg-emerald-100 text-emerald-700',
      REMOVE_MEMBER: 'bg-pink-100 text-pink-700',
      ASSIGN_MANAGER: 'bg-orange-100 text-orange-700',
    };

    return (
      <span className={`px-2 py-0.5 text-[10px] font-medium rounded ${map[action] || 'bg-gray-100 text-gray-700'}`}>
        {ACTION_LABELS[action] || action}
      </span>
    );
  };

  /* =====================================================
      DATA FETCH
  ===================================================== */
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
        console.error('Erreur dashboard', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [companyId]);

  if (loading) return <div className="p-6">Chargement...</div>;
  if (!dashboardData) return <div className="p-6">Impossible de charger le dashboard.</div>;

  const { stats, recentDocuments } = dashboardData;
  const storagePercentage = stats.storageLimit ? Math.min((stats.storageUsed / stats.storageLimit) * 100, 100) : 0;

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Dashboard"
        description="Vue d’ensemble de votre système documentaire"
        actions={
          <Button onClick={() => navigate('/upload')} className="gap-2">
            <Upload className="w-4 h-4" /> Uploader
          </Button>
        }
      />

      {/* STATS GRID */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Total Documents" value={stats.totalDocuments} icon={FileText} />
        <StatsCard title="Uploads récents" value={stats.recentUploads} icon={Upload} variant="success" />
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stockage utilisé</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatBytes(stats.storageUsed)}</div>
            <p className="text-xs text-muted-foreground mb-3">
              sur {stats.storageLimit ? formatBytes(stats.storageLimit) : 'Illimité'}
            </p>
            {stats.storageLimit && (
              <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${
                    storagePercentage > 90 ? 'bg-red-500' : storagePercentage > 70 ? 'bg-yellow-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${storagePercentage}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <StatsCard title="Utilisateurs actifs" value={stats.activeUsers} icon={Users} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* DOCUMENTS RECENTS */}
        <Card className="shadow-card">
          <CardHeader><CardTitle>Documents récents</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentDocuments.map((doc) => (
                <div key={doc.id} onClick={() => navigate('/documents')} className="flex items-center gap-4 p-3 rounded-lg cursor-pointer hover:bg-muted transition border border-transparent hover:border-border">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-sm">{doc.originalName || doc.filename}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {new Date(doc.createdAt).toLocaleDateString('fr-FR')} • {formatBytes(doc.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="ghost" className="w-full mt-4 text-xs" onClick={() => navigate('/documents')}>Voir tous les documents</Button>
          </CardContent>
        </Card>

        {/* ACTIVITE RECENTE */}
        <Card className="shadow-card">
          <CardHeader><CardTitle>Activité récente</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((event) => {
                const IconMap: any = {
                  CREATE: FileText,
                  DOWNLOAD: Download,
                  ADD_MEMBER: UserPlus,
                  REMOVE_MEMBER: UserMinus,
                  ASSIGN_MANAGER: ShieldCheck,
                  LOGIN: Users,
                };
                const Icon = IconMap[event.action] || Clock;

                return (
                  <div key={event.id} className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{event.userName}</p>
                      <p className="text-xs text-muted-foreground truncate italic">
                        {event.documentName || event.departmentName || "Système"}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-muted-foreground">{new Date(event.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                        {getActionBadge(event.action, event.archived)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button variant="ghost" className="w-full mt-4 text-xs" onClick={() => navigate('/audit')}>Voir tout l’historique</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}