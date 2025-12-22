import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Upload, LayoutGrid, Table2, Download, Trash2, Eye,
  Filter, Archive, X, FileText, AlertCircle
} from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { cn } from '@/lib/utils';
import { documentService, Document as DocumentType } from '@/services/document.service';

export default function Documents() {
  const navigate = useNavigate();
  const { viewMode, setViewMode } = useDocumentStore();

  const [allDocuments, setAllDocuments] = useState<DocumentType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');
  const [archiveLocation, setArchiveLocation] = useState('');
  const [archiveNotes, setArchiveNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 🔹 Charger les documents depuis le backend
  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        setLoading(true);
        setError(null);
        const docs = await documentService.getAll();
        console.log('Documents récupérés:', docs); // Debug
        setAllDocuments(docs);
      } catch (err: any) {
        console.error('Erreur lors de la récupération des documents', err);
        setError(err.message || 'Impossible de charger les documents');
      } finally {
        setLoading(false);
      }
    };
    fetchDocuments();
  }, []);

  // 🔹 Filtrer les documents selon la recherche
  const filteredDocs = allDocuments.filter(doc =>
    (doc.originalName ?.toLowerCase().includes(searchQuery.toLowerCase()) || false) ||
    (doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) || false)
  );

  // 🔹 Sélection / désélection
  const toggleSelectDoc = (docId: string) => {
    setSelectedDocs(prev =>
      prev.includes(docId)
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedDocs.length === filteredDocs.length && filteredDocs.length > 0) {
      setSelectedDocs([]);
    } else {
      setSelectedDocs(filteredDocs.map(doc => doc.id));
    }
  };

  // 🔹 Archivage
  const handleArchive = () => setShowArchiveModal(true);

  const confirmArchive = () => {
    console.log('Archiving documents:', selectedDocs);
    console.log('Reason:', archiveReason);
    console.log('Location:', archiveLocation);
    console.log('Notes:', archiveNotes);

    setShowArchiveModal(false);
    setSelectedDocs([]);
    setArchiveReason('');
    setArchiveLocation('');
    setArchiveNotes('');
    alert(`${selectedDocs.length} document(s) archivé(s) avec succès ! (Simulé)`);
  };

  // 🔹 Helpers d'affichage
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getOwnerName = (doc: DocumentType) => {
    if (doc.owner?.name) return doc.owner.name;
    if (doc.owner?.email) return doc.owner.email;
    return 'Non attribué';
  };

  const getDocType = (doc: DocumentType) => {
    return doc.type?.toUpperCase() || 'N/A';
  };

  const getTags = (doc: DocumentType) => doc.tags || [];
  
  const getPreviewUrl = (doc: DocumentType) => {
    if (doc.previewUrl) return doc.previewUrl;
    // Génère une preview par défaut selon le type
    const type = doc.type?.toLowerCase() || '';
    if (type.includes('pdf')) return '/icons/pdf-icon.png';
    if (type.includes('doc')) return '/icons/doc-icon.png';
    if (type.includes('xls')) return '/icons/excel-icon.png';
    return '/placeholder.png';
  };

  // 🔹 Loading state
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Chargement des documents...</p>
        </div>
      </div>
    );
  }

  // 🔹 Error state
  if (error) {
    return (
      <div className="p-6">
        <Card className="shadow-card">
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-destructive mb-4" />
            <h3 className="text-lg font-semibold mb-2">Erreur de chargement</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Réessayer</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Documents"
        description="Gérez tous vos documents en un seul endroit"
        actions={
          <>
            {selectedDocs.length > 0 && (
              <>
                <Button variant="outline" className="gap-2" onClick={() => setSelectedDocs([])}>
                  <X className="w-4 h-4" />
                  Désélectionner ({selectedDocs.length})
                </Button>
                <Button variant="secondary" className="gap-2" onClick={handleArchive}>
                  <Archive className="w-4 h-4" />
                  Archiver ({selectedDocs.length})
                </Button>
              </>
            )}
            <Button variant="outline" className="gap-2">
              <Filter className="w-4 h-4" />
              Filtres
            </Button>
            <Button onClick={() => navigate('/upload')} className="gap-2">
              <Upload className="w-4 h-4" />
              Uploader
            </Button>
          </>
        }
      />

      {/* Toolbar */}
      <Card className="shadow-card">
        <CardContent className="p-4 flex items-center justify-between gap-4">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Rechercher par titre ou tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="icon"
              onClick={() => setViewMode('table')}
            >
              <Table2 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="icon"
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Documents Display */}
      {viewMode === 'grid' ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredDocs.map((doc) => (
            <Card
              key={doc.id}
              className={cn(
                "shadow-card hover:shadow-card-hover transition-shadow cursor-pointer group relative",
                selectedDocs.includes(doc.id) ? 'ring-2 ring-primary/50' : ''
              )}
            >
              <div className="absolute top-3 left-3 z-10">
                <input
                  type="checkbox"
                  checked={selectedDocs.includes(doc.id)}
                  onChange={() => toggleSelectDoc(doc.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-5 h-5 rounded border-input cursor-pointer bg-card shadow-md checked:bg-primary checked:border-primary"
                />
              </div>

              {/* Badge du type de fichier */}
              <div className="absolute top-3 right-3 z-10">
                <span className="px-2 py-1 text-xs font-semibold rounded-md bg-primary text-primary-foreground shadow-md">
                  {getDocType(doc)}
                </span>
              </div>

              <div 
                className="aspect-[4/3] overflow-hidden rounded-t-xl bg-muted"
                onClick={() => navigate(`/documents/${doc.id}`)}
              >
                <img
                  src={getPreviewUrl(doc)}
                  alt={doc.originalName  || 'Document'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              
              <CardContent 
                className="p-4"
                onClick={() => navigate(`/documents/${doc.id}`)}
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold truncate flex-1">{doc.originalName || 'Sans titre'
}</h3>
                  <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  {formatFileSize(doc.size)} • {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('fr-FR') : ''}
                </p>
                {/* Propriétaire */}
                <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
                  <span className="font-medium">Par:</span> {getOwnerName(doc)}
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {getTags(doc).slice(0, 2).map((tag, idx) => (
                    <span key={idx} className="px-2 py-1 text-xs rounded-md bg-primary/10 text-primary">
                      {tag}
                    </span>
                  ))}
                  {getTags(doc).length > 2 && (
                    <span className="px-2 py-1 text-xs rounded-md bg-muted text-muted-foreground">
                      +{getTags(doc).length - 2}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 pt-3 border-t opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="ghost" className="flex-1 gap-1">
                    <Eye className="w-3 h-3" />
                    Voir
                  </Button>
                  <Button size="sm" variant="ghost" className="gap-1">
                    <Download className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="ghost" className="gap-1">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="shadow-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="w-16 px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedDocs.length === filteredDocs.length && filteredDocs.length > 0}
                        onChange={toggleSelectAll}
                        className="w-5 h-5 rounded border-input cursor-pointer checked:bg-primary checked:border-primary"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Titre</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Type</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Taille</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Tags</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Propriétaire</th>
                    <th className="px-6 py-3 text-left text-sm font-medium">Date</th>
                    <th className="px-6 py-3 text-right text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredDocs.map((doc) => (
                    <tr key={doc.id} className={cn("hover:bg-muted/50 transition-colors", selectedDocs.includes(doc.id) ? 'bg-primary/5' : '')}>
                      <td className="w-16 px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedDocs.includes(doc.id)}
                          onChange={() => toggleSelectDoc(doc.id)}
                          className="w-5 h-5 rounded border-input cursor-pointer checked:bg-primary checked:border-primary"
                        />
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                            <img src={getPreviewUrl(doc)} alt={doc.originalName  || 'Document'} className="w-full h-full object-cover" />
                          </div>
                          <span className="font-medium">{doc.originalName || 'Sans titre'
}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                        <span className="text-sm font-semibold text-primary">{getDocType(doc)}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                        {formatFileSize(doc.size)}
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                        <div className="flex flex-wrap gap-1">
                          {getTags(doc).slice(0, 2).map((tag, idx) => (
                            <span key={idx} className="px-2 py-1 text-xs rounded-md bg-primary/10 text-primary">{tag}</span>
                          ))}
                          {getTags(doc).length > 2 && (
                            <span className="px-2 py-1 text-xs rounded-md bg-muted text-muted-foreground">
                              +{getTags(doc).length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                        {getOwnerName(doc)}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                        {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); navigate(`/documents/${doc.id}`); }}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); alert(`Télécharger: ${doc.originalName  || 'Document'}`); }}>
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); alert(`Supprimer: ${doc.originalName  || 'Document'}`); }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {filteredDocs.length === 0 && !loading && (
        <Card className="shadow-card">
          <CardContent className="p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Aucun document trouvé</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery ? 'Essayez de modifier vos critères de recherche' : 'Commencez par uploader votre premier document'}
            </p>
            {!searchQuery && (
              <Button onClick={() => navigate('/upload')} className="gap-2">
                <Upload className="w-4 h-4" />
                Uploader un document
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Archive Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <Card className="max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold">Archiver les documents</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowArchiveModal(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <p className="text-muted-foreground mb-6">
                Vous êtes sur le point d'archiver <strong>{selectedDocs.length}</strong> document(s).
              </p>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="archive-reason" className="mb-2 block">Raison de l'archivage <span className="text-destructive">*</span></Label>
                  <Input id="archive-reason" placeholder="Ex: Projet terminé" value={archiveReason} onChange={(e) => setArchiveReason(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="archive-location" className="mb-2 block">Emplacement d'archivage <span className="text-destructive">*</span></Label>
                  <Input id="archive-location" placeholder="Ex: Archives/2024/Q4" value={archiveLocation} onChange={(e) => setArchiveLocation(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="archive-notes" className="mb-2 block">Notes additionnelles (optionnel)</Label>
                  <Textarea id="archive-notes" placeholder="Ajoutez des notes..." value={archiveNotes} onChange={(e) => setArchiveNotes(e.target.value)} rows={4} />
                </div>
                <Card className="bg-muted/30 p-4">
                  <p className="font-medium mb-2 text-sm">Documents sélectionnés:</p>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {allDocuments.filter(doc => selectedDocs.includes(doc.id)).slice(0,3).map(doc => (
                      <li key={doc.id} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                        {doc.originalName || 'Sans titre'
}
                      </li>
                    ))}
                    {selectedDocs.length > 3 && (
                      <li className="flex items-center gap-2 text-sm text-muted">
                        <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full"></span>
                        Et {selectedDocs.length - 3} autre(s)...
                      </li>
                    )}
                  </ul>
                </Card>
              </div>

              <div className="flex items-center gap-3 mt-6 pt-6 border-t">
                <Button variant="outline" className="flex-1" onClick={() => setShowArchiveModal(false)}>Annuler</Button>
                <Button className="flex-1 gap-2" onClick={confirmArchive} disabled={!archiveReason || !archiveLocation}>
                  <Archive className="w-4 h-4" />
                  Archiver
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}