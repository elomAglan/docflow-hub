import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatsCard } from '@/components/stats/StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Upload, HardDrive, Users, Clock, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardService, DashboardResponse } from '@/services/Dashboard.service';
import { AuditService, AuditLog } from '@/services/audit.service';
import { authService } from '@/services/authService';

export default function Dashboard() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [recentActivity, setRecentActivity] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // 🔹 Récupération du companyId depuis l'utilisateur connecté
  const user = authService.getUser();
  const companyId = user?.company?.id;

  // 🔹 Helper pour badges par action
  const getActionBadge = (action: string, archived?: boolean) => {
    if (archived) return <span className="px-2 py-1 text-xs rounded-md bg-gray-200 text-gray-800">Archivé</span>;

    switch (action) {
      case 'CREATE': return <span className="px-2 py-1 text-xs rounded-md bg-green-100 text-green-700">Création</span>;
      case 'UPDATE': return <span className="px-2 py-1 text-xs rounded-md bg-blue-100 text-blue-700">Modification</span>;
      case 'DELETE': return <span className="px-2 py-1 text-xs rounded-md bg-red-100 text-red-700">Suppression</span>;
      case 'DOWNLOAD': return <span className="px-2 py-1 text-xs rounded-md bg-purple-100 text-purple-700">Téléchargement</span>;
      case 'VIEW': return <span className="px-2 py-1 text-xs rounded-md bg-gray-100 text-gray-700">Consultation</span>;
      case 'UPLOAD': return <span className="px-2 py-1 text-xs rounded-md bg-indigo-100 text-indigo-700">Upload</span>;
      case 'LOGIN': return <span className="px-2 py-1 text-xs rounded-md bg-yellow-100 text-yellow-700">Connexion</span>;
      case 'ARCHIVE': return <span className="px-2 py-1 text-xs rounded-md bg-gray-200 text-gray-800">Archivage</span>;
      default: return <span className="px-2 py-1 text-xs rounded-md bg-gray-100 text-gray-700">{action}</span>;
    }
  };

  useEffect(() => {
    if (!companyId) return;

    async function fetchDashboard() {
      try {
        // Documents récents + stats
        const data = await DashboardService.getCompanyDashboard(companyId);
        setDashboardData(data);

        // 🔹 Activité récente via AuditService (seulement 5 derniers événements)
        const activityRes = await AuditService.getAll({ page: 1, limit: 5 });
        setRecentActivity(activityRes.data);
      } catch (err) {
        console.error('Erreur en récupérant le dashboard :', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, [companyId]);

  if (loading) return <div>Chargement...</div>;
  if (!dashboardData) return <div>Impossible de charger les données.</div>;

  const { stats, recentDocuments } = dashboardData;

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Dashboard"
        description="Vue d'ensemble de votre système documentaire"
        actions={
          <Button onClick={() => navigate('/upload')} className="gap-2">
            <Upload className="w-4 h-4" />
            Uploader
          </Button>
        }
      />

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Documents"
          value={stats.totalDocuments}
          icon={FileText}
          trend={{ value: 12, isPositive: true }}
          variant="default"
        />
        <StatsCard
          title="Uploads Récents"
          value={stats.recentUploads}
          icon={Upload}
          trend={{ value: 8, isPositive: true }}
          variant="success"
        />
        <StatsCard
          title="Stockage Utilisé"
          value={`${(stats.storageUsed / 1024 / 1024 / 1024).toFixed(2)} GB`}
          icon={HardDrive}
          trend={{ value: 5, isPositive: false }}
          variant="warning"
        />
        <StatsCard
          title="Utilisateurs Actifs"
          value={stats.activeUsers}
          icon={Users}
          variant="default"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Documents */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Documents Récents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                  onClick={() => navigate(`/documents/${doc.id}`)}
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                    {doc.previewUrl ? (
                      <img src={doc.previewUrl} alt={doc.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">📄</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{doc.title}</p>
                    <p className="text-sm text-muted-foreground truncate">
                      {doc.owner?.name || 'Inconnu'} • {new Date(doc.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.tags?.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 text-xs rounded-md bg-primary/10 text-primary"
                      >
                        {tag}
                      </span>
                    ))}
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

        {/* Recent Activity */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Activité Récente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((event) => {
                const icons: Record<string, any> = {
                  CREATE: FileText,
                  UPDATE: FileText,
                  DELETE: FileText,
                  VIEW: FileText,
                  DOWNLOAD: Download,
                  UPLOAD: Upload,
                  ARCHIVE: FileText,
                  LOGIN: Users,
                };
                const Icon = icons[event.action] || FileText;

                return (
                  <div key={event.id} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{event.userName || 'Inconnu'}</p>
                      <p className="text-sm text-muted-foreground truncate">
                        {event.documentName
                          ? `${event.action} sur ${event.documentName}`
                          : event.action}
                      </p>
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {event.createdAt
                          ? new Date(event.createdAt).toLocaleString('fr-FR')
                          : 'Date inconnue'}
                      </div>
                      <div className="mt-1">{getActionBadge(event.action, event.archived)}</div>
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
              Voir tout l'historique
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
