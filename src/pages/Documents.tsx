import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Upload, LayoutGrid, Table2, Download, Trash2, Eye,
  MoreVertical, Edit, X, Filter
} from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { documentService, Document as DocumentType } from '@/services/document.service';
import { toast } from "sonner";
import { authService } from '@/services/authService';
import { Badge } from "@/components/ui/badge";

export default function Documents() {
  const navigate = useNavigate();
  const { viewMode, setViewMode } = useDocumentStore();
  const [allDocuments, setAllDocuments] = useState<DocumentType[]>([]);
  const [allCategories, setAllCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // 🔹 États pour la modification
  const [editingDoc, setEditingDoc] = useState<DocumentType | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [newVisibility, setNewVisibility] = useState<'private' | 'public'>('private');
  const [newTags, setNewTags] = useState(''); // ✅ Nouvel état pour les tags

  const isAdmin = authService.isAdmin();

  // --- Récupération documents
  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const docs = await documentService.getAll();
      setAllDocuments(docs);
    } catch {
      toast.error("Erreur lors du chargement des documents");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const cats = await documentService.getCategories();
      setAllCategories(cats);
    } catch {
      toast.error("Impossible de récupérer les catégories");
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchCategories();
  }, []);

  // --- Filtrage
  const filteredDocs = useMemo(() => {
    return allDocuments.filter(doc => {
      const matchesSearch = doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = categoryFilter === '' || doc.category?.id === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [allDocuments, searchQuery, categoryFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };
  const toggleSelectAll = () => {
    setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));
  };

  // --- Actions
  const handleDownload = async (docs: DocumentType[]) => {
    try {
      for (const doc of docs) {
        const blob = await documentService.downloadFile(doc.id);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', doc.originalName || 'fichier');
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch {
      toast.error("Erreur de téléchargement");
    }
  };

  const handleDelete = async (ids: string[]) => {
    if (!isAdmin) {
      toast.error("Vous n'avez pas les droits pour supprimer.");
      return; 
    }
    if (!confirm(`Supprimer ${ids.length} document(s) ?`)) return;
    try {
      await Promise.all(ids.map(id => documentService.delete(id)));
      setAllDocuments(prev => prev.filter(d => !ids.includes(d.id)));
      setSelectedIds([]);
      toast.success("Supprimé avec succès");
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleView = async (doc: DocumentType) => {
    const blob = await documentService.downloadFile(doc.id);
    window.open(window.URL.createObjectURL(blob), '_blank');
  };

  // 🔹 Ouvrir le modal d'édition
  const openEdit = (doc: DocumentType) => {
    setEditingDoc(doc);
    setNewCategory(doc.category?.id || '');
    setNewVisibility(doc.visibility || 'private');
    // ✅ Conversion Array -> String pour l'input (ex: "tag1, tag2")
    setNewTags(doc.tags ? doc.tags.join(', ') : '');
  };

  // 🔹 Sauvegarder les modifications
  const handleUpdate = async () => {
    if (!editingDoc) return;
    try {
      await documentService.update(editingDoc.id, { 
        categoryId: newCategory, 
        visibility: newVisibility,
        tags: newTags // ✅ Envoi de la chaîne "tag1, tag2"
      });
      toast.success('Document mis à jour');
      fetchDocuments(); // Rafraîchir la liste
      setEditingDoc(null);
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
  };

  const getPreviewUrl = (doc: DocumentType) => {
    const ext = doc.originalName?.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf') return '/png/pdf.png';
    if (['jpg','jpeg','png','webp','svg'].includes(ext)) return '/png/image.png';
    if (['doc','docx'].includes(ext)) return '/png/word.png';
    if (['xls','xlsx','csv'].includes(ext)) return '/png/excel.png';
    if (['ppt','pptx'].includes(ext)) return '/png/power point.png';
    return '/png/file.png';
  };

  const ActionMenu = ({ doc }: { doc: DocumentType }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleView(doc)}><Eye className="mr-2 h-4 w-4" /> Voir</DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleDownload([doc])}><Download className="mr-2 h-4 w-4" /> Télécharger</DropdownMenuItem>
        {isAdmin && (
          <>
            <DropdownMenuItem onClick={() => openEdit(doc)}>
              <Edit className="mr-2 h-4 w-4" /> Modifier
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => handleDelete([doc.id])}>
              <Trash2 className="mr-2 h-4 w-4" /> Supprimer
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="h-full flex flex-col space-y-3 overflow-hidden p-6">
      {/* Header */}
      <div className="flex-shrink-0">
        <PageHeader
          title="Documents"
          description="Gestion de vos fichiers"
          actions={
            isAdmin && (
              <Button onClick={() => navigate('/upload')} size="sm" className="gap-2">
                <Upload className="w-4 h-4" /> Uploader
              </Button>
            )
          }
        />
      </div>

      {/* Barre d'outils */}
      <Card className="flex-shrink-0 shadow-sm border-muted">
        <CardContent className="p-2 px-3 flex items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-2">
            {selectedIds.length > 0 ? (
              <div className="flex items-center gap-2 bg-primary/5 px-3 py-1 rounded-md border border-primary/20">
                <span className="text-sm font-bold text-primary">{selectedIds.length} sélectionnés</span>
                <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => handleDownload(allDocuments.filter(d => selectedIds.includes(d.id)))}>Télécharger</Button>
                {isAdmin && (
                  <Button variant="ghost" size="sm" className="h-8 text-xs text-destructive" onClick={() => handleDelete(selectedIds)}>Supprimer</Button>
                )}
                <Button variant="ghost" size="sm" className="h-8" onClick={() => setSelectedIds([])}><X className="w-4 h-4" /></Button>
              </div>
            ) : (
              <>
                <div className="relative flex-1 max-w-md">
                  <Input className="pl-9 h-9" placeholder="Rechercher..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  <Filter className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                </div>
                <select className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm outline-none cursor-pointer" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="">Toutes les catégories</option>
                  {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </>
            )}
          </div>
          <div className="flex bg-muted/50 p-1 rounded-md">
            <Button variant={viewMode === 'table' ? 'secondary' : 'ghost'} size="sm" className="h-7 w-8 p-0" onClick={() => setViewMode('table')}><Table2 className="w-4 h-4" /></Button>
            <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" className="h-7 w-8 p-0" onClick={() => setViewMode('grid')}><LayoutGrid className="w-4 h-4" /></Button>
          </div>
        </CardContent>
      </Card>

      {/* Liste Documents */}
      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-0">
        {loading ? (
          <div className="flex justify-center py-10 text-muted-foreground italic text-sm">Chargement...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex justify-center py-10 text-muted-foreground text-sm">Aucun document trouvé.</div>
        ) : viewMode === 'grid' ? (
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 pb-4">
            {filteredDocs.map((doc) => (
              <Card key={doc.id} className={`group transition-all flex flex-col overflow-hidden shadow-none border-muted/60 ${selectedIds.includes(doc.id) ? 'ring-2 ring-primary' : 'hover:border-primary/50'}`}>
                <div className="aspect-square bg-muted/20 flex items-center justify-center p-8 relative">
                  <div className="absolute top-2 left-2 z-10">
                    <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                  </div>
                  <img src={getPreviewUrl(doc)} alt="" className="w-16 h-16 object-contain" />
                  <div className="absolute top-1 right-1"><ActionMenu doc={doc} /></div>
                </div>
                <CardContent className="p-3 border-t">
                  <h3 className="text-sm font-medium leading-tight line-clamp-2 min-h-[2.5rem]">{doc.originalName}</h3>
                  <div className="flex flex-wrap gap-1 mt-2 mb-2">
                    {doc.tags?.slice(0, 3).map((tag, i) => (
                      <span key={i} className="text-[9px] bg-secondary px-1 rounded text-secondary-foreground">{tag}</span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] text-muted-foreground">{formatFileSize(doc.size)}</p>
                    <span className="text-[9px] bg-muted px-1.5 py-0.5 rounded">{doc.category?.name || 'Sans catégorie'}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-md border border-muted shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead className="bg-muted/50 text-[11px] text-muted-foreground uppercase border-b sticky top-0 z-10">
                <tr>
                  <th className="p-3 w-10"><Checkbox checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} onCheckedChange={toggleSelectAll} /></th>
                  <th className="p-3">Document</th>
                  <th className="p-3">Tags</th>
                  <th className="p-3">Taille</th>
                  <th className="p-3">Catégorie</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className={`hover:bg-muted/30 transition-colors ${selectedIds.includes(doc.id) ? 'bg-primary/5' : ''}`}>
                    <td className="p-3"><Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} /></td>
                    <td className="p-3 flex items-center gap-3">
                      <img src={getPreviewUrl(doc)} className="w-7 h-7 object-contain" alt="" />
                      <span className="text-sm font-medium truncate max-w-[300px]">{doc.originalName}</span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {doc.tags?.slice(0, 2).map((tag, i) => (
                          <Badge key={i} variant="outline" className="text-[10px] h-5 px-1">{tag}</Badge>
                        ))}
                        {doc.tags && doc.tags.length > 2 && <span className="text-[10px] text-muted-foreground">+{doc.tags.length - 2}</span>}
                      </div>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{formatFileSize(doc.size)}</td>
                    <td className="p-3 text-xs">{doc.category?.name || '-'}</td>
                    <td className="p-3 text-right"><ActionMenu doc={doc} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 🔹 MODAL ÉDITION */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-md w-[350px] flex flex-col gap-4 shadow-lg border">
            <h3 className="text-sm font-bold">Modifier le document</h3>
            
            <label className="flex flex-col text-xs gap-1 font-medium">
              Catégorie
              <select className="border rounded px-2 py-1 text-sm bg-background cursor-pointer h-9" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                <option value="">Sélectionner</option>
                {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
            </label>

            {/* ✅ Champ Tags Ajouté */}
            <label className="flex flex-col text-xs gap-1 font-medium">
              Tags
              <Input 
                value={newTags} 
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="Ex: important, facture, 2024"
                className="h-9"
              />
              <span className="text-[10px] text-muted-foreground font-normal">Séparez les tags par des virgules.</span>
            </label>

            <label className="flex flex-col text-xs gap-1 font-medium">
              Visibilité
              <select className="border rounded px-2 py-1 text-sm bg-background cursor-pointer h-9" value={newVisibility} onChange={(e) => setNewVisibility(e.target.value as 'private' | 'public')}>
                <option value="private">Privé (Moi & Admin)</option>
                <option value="public">Public (Tout le monde)</option>
              </select>
            </label>

            <div className="flex justify-end gap-2 mt-4">
              <Button size="sm" variant="ghost" onClick={() => setEditingDoc(null)}>Annuler</Button>
              <Button size="sm" onClick={handleUpdate}>Enregistrer</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}