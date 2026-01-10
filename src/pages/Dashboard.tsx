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
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardService, DashboardResponse } from '@/services/Dashboard.service';
import { AuditService, AuditLog } from '@/services/audit.service';
import { authService } from '@/services/authService';

/* =====================================================
    UTILS
===================================================== */
const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes) return '0 Octets';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go', 'To', 'Po'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] =
    useState<DashboardResponse | null>(null);
  const [recentActivity, setRecentActivity] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const user = authService.getUser();
  const companyId = user?.company?.id;

  /* =====================================================
      BADGES ACTIONS
  ===================================================== */
  const getActionBadge = (action: string, archived?: boolean) => {
    if (archived) {
      return (
        <span className="px-2 py-1 text-xs rounded-md bg-gray-200 text-gray-800">
          Archivé
        </span>
      );
    }

    const map: Record<string, string> = {
      CREATE: 'bg-green-100 text-green-700',
      UPDATE: 'bg-blue-100 text-blue-700',
      DELETE: 'bg-red-100 text-red-700',
      DOWNLOAD: 'bg-purple-100 text-purple-700',
      VIEW: 'bg-gray-100 text-gray-700',
      UPLOAD: 'bg-indigo-100 text-indigo-700',
      LOGIN: 'bg-yellow-100 text-yellow-700',
      ARCHIVE: 'bg-gray-200 text-gray-800',
    };

    return (
      <span
        className={`px-2 py-1 text-xs rounded-md ${
          map[action] || 'bg-gray-100 text-gray-700'
        }`}
      >
        {action}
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
        const dashboard = await DashboardService.getCompanyDashboard(companyId);
        setDashboardData(dashboard);

        const activity = await AuditService.getAll({ page: 1, limit: 5 });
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
  if (!dashboardData)
    return <div className="p-6">Impossible de charger le dashboard.</div>;

  const { stats, recentDocuments } = dashboardData;

  // Calcul du pourcentage pour la barre de progression
  const storagePercentage = stats.storageLimit
    ? Math.min((stats.storageUsed / stats.storageLimit) * 100, 100)
    : 0;

  /* =====================================================
      RENDER
  ===================================================== */
  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Dashboard"
        description="Vue d’ensemble de votre système documentaire"
        actions={
          <Button onClick={() => navigate('/upload')} className="gap-2">
            <Upload className="w-4 h-4" />
            Uploader
          </Button>
        }
      />

      {/* ================= STATS GRID ================= */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Documents"
          value={stats.totalDocuments}
          icon={FileText}
        />
        <StatsCard
          title="Uploads récents"
          value={stats.recentUploads}
          icon={Upload}
          variant="success"
        />

        {/* Carte Stockage Personnalisée avec Barre de progression */}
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
            
            {/* Barre de progression */}
            {stats.storageLimit && (
              <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${
                    storagePercentage > 90 ? 'bg-red-500' : 
                    storagePercentage > 70 ? 'bg-yellow-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${storagePercentage}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <StatsCard
          title="Utilisateurs actifs"
          value={stats.activeUsers}
          icon={Users}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ================= DOCUMENTS RECENTS ================= */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Documents récents</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="space-y-3">
              {recentDocuments.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Aucun document récent
                </p>
              )}

              {recentDocuments.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => navigate('/documents')}
                  className="flex items-center gap-4 p-3 rounded-lg cursor-pointer hover:bg-muted transition"
                >
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {doc.originalName || doc.filename || 'Document sans nom'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      Par {doc.owner?.name || doc.uploaderName || 'Inconnu'} •{' '}
                      {new Date(doc.createdAt).toLocaleDateString('fr-FR')} •{' '}
                      {formatBytes(doc.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => navigate('/documents')}
            >
              Voir tous les documents
            </Button>
          </CardContent>
        </Card>

        {/* ================= ACTIVITE RECENTE ================= */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Activité récente</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((event) => {
                const Icon = {
                  CREATE: FileText,
                  UPDATE: FileText,
                  DELETE: FileText,
                  VIEW: FileText,
                  DOWNLOAD: Download,
                  UPLOAD: Upload,
                  ARCHIVE: FileText,
                  LOGIN: Users,
                }[event.action] || FileText;

                return (
                  <div key={event.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {event.userName || 'Inconnu'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {event.documentName
                          ? `${event.action} : ${event.documentName}`
                          : event.action}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {new Date(event.createdAt).toLocaleString('fr-FR')}
                        </span>
                        {getActionBadge(event.action, event.archived)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => navigate('/audit')}
            >
              Voir tout l’historique
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}