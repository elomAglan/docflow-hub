import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Edit, Share2, Trash2, Clock, User, FileText } from 'lucide-react';
import { mockDocuments, mockAuditEvents } from '@/lib/mockData';
import { useParams, useNavigate } from 'react-router-dom';

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const document = mockDocuments.find((doc) => doc.id === id);

  if (!document) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Document non trouvé</h3>
            <Button onClick={() => navigate('/documents')}>
              Retour aux documents
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={document.title}
        description={document.description || 'Détails du document'}
        actions={
          <>

                <Button variant="outline" className="gap-2" onClick={() => navigate('/documents')}>
        ← Retour
      </Button>
            <Button variant="outline" className="gap-2">
              <Edit className="w-4 h-4" />
              Modifier
            </Button>
            <Button variant="outline" className="gap-2">
              <Share2 className="w-4 h-4" />
              Partager
            </Button>
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Télécharger
            </Button>
            <Button variant="destructive" className="gap-2">
              <Trash2 className="w-4 h-4" />
              Supprimer
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Preview */}
        <div className="lg:col-span-2">
          <Card className="shadow-card">
            <CardContent className="p-0">
              <div className="aspect-[16/10] bg-muted rounded-t-xl overflow-hidden">
                <img
                  src={document.previewUrl}
                  alt={document.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <h3 className="font-semibold mb-2">Aperçu du document</h3>
                <p className="text-sm text-muted-foreground">
                  Prévisualisation de {document.title}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Metadata */}
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Informations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Type</label>
                <p className="text-sm mt-1 uppercase">{document.type}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Taille</label>
                <p className="text-sm mt-1">{formatFileSize(document.size)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Catégorie</label>
                <p className="text-sm mt-1">{document.category || 'Non classé'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Tags</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {document.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 text-xs rounded-md bg-primary/10 text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Propriétaire</label>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{document.owner.name}</p>
                    <p className="text-xs text-muted-foreground">{document.owner.email}</p>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Créé le</label>
                <p className="text-sm mt-1">
                  {new Date(document.createdAt).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Modifié le</label>
                <p className="text-sm mt-1">
                  {new Date(document.updatedAt).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Audit Timeline */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Historique</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockAuditEvents.map((event) => (
                  <div key={event.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{event.actor.name}</p>
                      <p className="text-sm text-muted-foreground">{event.details}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(event.timestamp).toLocaleString('fr-FR')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
