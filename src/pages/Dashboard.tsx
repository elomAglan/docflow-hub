import { PageHeader } from '@/components/layout/PageHeader';
import { StatsCard } from '@/components/stats/StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Upload, HardDrive, Users, Clock, Download } from 'lucide-react';
import { mockDocuments, mockStats, mockAuditEvents } from '@/lib/mockData';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const recentDocs = mockDocuments.slice(0, 5);
  const recentActivity = mockAuditEvents.slice(0, 5);

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Dashboard"
        description="Vue d'ensemble de votre système documentaire"
        actions={
          <>
            <Button onClick={() => navigate('/upload')} className="gap-2">
              <Upload className="w-4 h-4" />
              Uploader
            </Button>
          </>
        }
      />

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Documents"
          value={mockStats.totalDocuments}
          icon={FileText}
          trend={{ value: 12, isPositive: true }}
          variant="default"
        />
        <StatsCard
          title="Uploads Récents"
          value={mockStats.recentUploads}
          icon={Upload}
          trend={{ value: 8, isPositive: true }}
          variant="success"
        />
        <StatsCard
          title="Stockage Utilisé"
          value={`${mockStats.storageUsed} GB`}
          icon={HardDrive}
          trend={{ value: 5, isPositive: false }}
          variant="warning"
        />
        <StatsCard
          title="Utilisateurs Actifs"
          value={mockStats.activeUsers}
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
              {recentDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                  onClick={() => navigate(`/documents/${doc.id}`)}
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                    <img src={doc.previewUrl} alt={doc.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{doc.title}</p>
                    <p className="text-sm text-muted-foreground truncate">
                      {doc.owner.name} • {new Date(doc.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.tags.slice(0, 2).map((tag) => (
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
                const icons = {
                  UPLOAD: Upload,
                  DOWNLOAD: Download,
                  EDIT: FileText,
                  VIEW: FileText,
                  DELETE: FileText,
                  SHARE: FileText,
                };
                const Icon = icons[event.action];

                return (
                  <div key={event.id} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {event.actor.name}
                      </p>
                      <p className="text-sm text-muted-foreground">{event.details}</p>
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {new Date(event.timestamp).toLocaleString('fr-FR')}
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
              Voir tout l'historique
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
