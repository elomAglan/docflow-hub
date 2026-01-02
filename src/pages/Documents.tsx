import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Upload, LayoutGrid, Table2, Download, Trash2, Eye,
  MoreVertical, Edit, X, Search, Calendar, User, HardDrive, CheckCircle2, Loader2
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

  // 🔹 États des Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // 🔹 États pour la modification
  const [editingDoc, setEditingDoc] = useState<DocumentType | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [newVisibility, setNewVisibility] = useState<'private' | 'public'>('private');
  const [newTags, setNewTags] = useState('');

  const isAdmin = authService.isAdmin();

  /* ======================= UTILS ======================= */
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

  /* ======================= DATA FETCH ======================= */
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

  /* ======================= FILTRAGE ======================= */
  const filteredDocs = useMemo(() => {
    return allDocuments.filter(doc => {
      const matchesSearch = !searchQuery || 
        doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = !categoryFilter || doc.category?.id === categoryFilter;
      const matchesDate = !dateFilter || (doc.createdAt && doc.createdAt.startsWith(dateFilter));
      const matchesOwner = !ownerFilter || doc.owner?.name?.toLowerCase().includes(ownerFilter.toLowerCase());

      let matchesSize = true;
      if (sizeFilter !== 'all') {
        const sizeInMB = doc.size / (1024 * 1024);
        if (sizeFilter === 'small') matchesSize = sizeInMB < 1;
        if (sizeFilter === 'medium') matchesSize = sizeInMB >= 1 && sizeInMB <= 10;
        if (sizeFilter === 'large') matchesSize = sizeInMB > 10;
      }

      return matchesSearch && matchesCategory && matchesDate && matchesOwner && matchesSize;
    });
  }, [allDocuments, searchQuery, categoryFilter, dateFilter, ownerFilter, sizeFilter]);

  const hasActiveFilters = searchQuery !== '' || categoryFilter !== '' || dateFilter !== '' || ownerFilter !== '' || sizeFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('');
    setDateFilter('');
    setOwnerFilter('');
    setSizeFilter('all');
  };

  /* ======================= ACTIONS ======================= */
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));
  };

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
    if (!isAdmin) return toast.error("Droits insuffisants");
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
    try {
      const blob = await documentService.downloadFile(doc.id);
      window.open(window.URL.createObjectURL(blob), '_blank');
    } catch {
      toast.error("Erreur lors de l'aperçu");
    }
  };

  const openEdit = (doc: DocumentType) => {
    setEditingDoc(doc);
    setNewCategory(doc.category?.id || '');
    setNewVisibility(doc.visibility || 'private');
    setNewTags(doc.tags ? doc.tags.join(', ') : '');
  };

  const handleUpdate = async () => {
    if (!editingDoc) return;
    try {
      await documentService.update(editingDoc.id, { 
        categoryId: newCategory, 
        visibility: newVisibility,
        tags: newTags 
      });
      toast.success('Document mis à jour');
      fetchDocuments();
      setEditingDoc(null);
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const ActionMenu = ({ doc }: { doc: DocumentType }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleView(doc)}><Eye className="mr-2 h-4 w-4" /> Voir</DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleDownload([doc])}><Download className="mr-2 h-4 w-4" /> Télécharger</DropdownMenuItem>
        {isAdmin && (
          <>
            <DropdownMenuItem onClick={() => openEdit(doc)}><Edit className="mr-2 h-4 w-4" /> Modifier</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => handleDelete([doc.id])}><Trash2 className="mr-2 h-4 w-4" /> Supprimer</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    // CONTENEUR PRINCIPAL FIXE (Full Height)
    <div className="flex flex-col h-[calc(100vh-20px)] overflow-hidden p-6 max-w-7xl mx-auto space-y-4">
      
      {/* 1. Header (FIXE) */}
      <div className="shrink-0">
        <PageHeader
          title="Documents"
          description="Gestion centralisée de vos fichiers"
          actions={isAdmin && <Button onClick={() => navigate('/upload')} size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"><Upload className="w-4 h-4" /> Uploader</Button>}
        />
      </div>

      {/* 2. Barre d'outils (FIXE) */}
      <Card className="shrink-0 shadow-sm border-slate-200 bg-slate-50/50">
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <Input className="pl-9 h-9 bg-white border-slate-200 focus:ring-blue-500" placeholder="Rechercher..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="relative">
              <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <Input className="pl-9 h-9 bg-white border-slate-200" placeholder="Propriétaire..." value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <Input type="date" className="pl-9 h-9 bg-white border-slate-200" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            </div>
            <div className="relative">
              <HardDrive className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <select className="pl-9 w-full h-9 rounded-md border border-slate-200 bg-white text-sm outline-none px-3" value={sizeFilter} onChange={(e) => setSizeFilter(e.target.value)}>
                <option value="all">Toutes les tailles</option>
                <option value="small">Petit (&lt; 1 Mo)</option>
                <option value="medium">Moyen (1 - 10 Mo)</option>
                <option value="large">Gros (&gt; 10 Mo)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-3 gap-4">
            <div className="flex items-center gap-2">
              <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none cursor-pointer hover:bg-slate-50" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">Toutes les catégories</option>
                {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-blue-600 hover:bg-blue-50">
                  <X className="w-4 h-4 mr-1" /> Réinitialiser
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-md border border-blue-200 shadow-sm animate-in fade-in zoom-in-95">
                  <span className="text-xs font-bold text-slate-600 px-2">{selectedIds.length} sélectionné(s)</span>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-blue-600 hover:text-blue-700" onClick={() => handleDownload(allDocuments.filter(d => selectedIds.includes(d.id)))}>
                    <Download className="w-3.5 h-3.5 mr-1" /> DL
                  </Button>
                  {isAdmin && (
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-red-600 hover:bg-red-50" onClick={() => handleDelete(selectedIds)}>
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Suppr.
                    </Button>
                  )}
                  <div className="w-[1px] h-4 bg-slate-200 mx-1" />
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setSelectedIds([])}><X className="w-3.5 h-3.5" /></Button>
                </div>
              )}
              <div className="flex bg-slate-100 p-1 rounded-md border border-slate-200">
                <Button variant={viewMode === 'table' ? 'default' : 'ghost'} size="sm" className={`h-7 w-8 p-0 ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-sm hover:bg-white' : 'hover:bg-slate-200'}`} onClick={() => setViewMode('table')}><Table2 className="w-4 h-4" /></Button>
                <Button variant={viewMode === 'grid' ? 'default' : 'ghost'} size="sm" className={`h-7 w-8 p-0 ${viewMode === 'grid' ? 'bg-white text-blue-600 shadow-sm hover:bg-white' : 'hover:bg-slate-200'}`} onClick={() => setViewMode('grid')}><LayoutGrid className="w-4 h-4" /></Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. ZONE DE CONTENU (SCROLL INTERNE) */}
      <div className="flex-1 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col">
        {/* Le scroll se fait uniquement ici */}
        <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200">
            {loading ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400">
                <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-600" />
                <p className="text-sm font-medium">Chargement des documents...</p>
            </div>
            ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 gap-2">
                <Search className="w-12 h-12 opacity-20" />
                <p className="text-lg font-medium">Aucun document trouvé</p>
                <Button variant="link" onClick={resetFilters}>Effacer les filtres</Button>
            </div>
            ) : viewMode === 'grid' ? (
            // MODE GRILLE
            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 p-4">
                {filteredDocs.map((doc) => (
                <Card key={doc.id} className={`group transition-all flex flex-col overflow-hidden shadow-none border-slate-200 hover:border-blue-300 hover:shadow-md ${selectedIds.includes(doc.id) ? 'ring-2 ring-blue-500 bg-blue-50/30' : ''}`}>
                    <div className="aspect-square bg-slate-50 flex items-center justify-center p-8 relative">
                    <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                    </div>
                    <img src={getPreviewUrl(doc)} alt="" className="w-16 h-16 object-contain drop-shadow-sm" />
                    <div className="absolute top-1 right-1"><ActionMenu doc={doc} /></div>
                    </div>
                    <CardContent className="p-3 border-t border-slate-100">
                    <h3 className="text-sm font-medium leading-tight line-clamp-2 min-h-[2.5rem] text-slate-700">{doc.originalName}</h3>
                    <div className="flex flex-wrap gap-1 mt-2 mb-2">
                        {doc.tags?.slice(0, 3).map((tag, i) => (
                        <span key={i} className="text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-medium">{tag}</span>
                        ))}
                    </div>
                    <div className="flex items-center justify-between mt-auto">
                        <p className="text-[10px] text-slate-400">{formatFileSize(doc.size)}</p>
                        <Badge variant="secondary" className="text-[9px] font-normal h-5 bg-slate-100 text-slate-600 hover:bg-slate-200">{doc.category?.name || 'Sans'}</Badge>
                    </div>
                    </CardContent>
                </Card>
                ))}
            </div>
            ) : (
            // MODE TABLEAU
            <table className="w-full text-left border-separate border-spacing-0 text-sm">
                <thead className="bg-slate-50/95 backdrop-blur supports-[backdrop-filter]:bg-slate-50/50 sticky top-0 z-20 shadow-sm">
                <tr>
                    <th className="p-4 w-12 border-b border-slate-200">
                        <Checkbox checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} onCheckedChange={toggleSelectAll} />
                    </th>
                    <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Document</th>
                    <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Propriétaire</th>
                    <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Taille</th>
                    <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Catégorie</th>
                    <th className="p-4 font-semibold text-slate-600 border-b border-slate-200 text-right pr-6">Actions</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDocs.map((doc) => (
                    <tr key={doc.id} className={`group hover:bg-slate-50/80 transition-colors ${selectedIds.includes(doc.id) ? 'bg-blue-50/50' : ''}`}>
                    <td className="p-4 text-center">
                        <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                    </td>
                    <td className="p-4">
                        <div className="flex items-center gap-3">
                        <img src={getPreviewUrl(doc)} className="w-8 h-8 object-contain" alt="" />
                        <div className="flex flex-col">
                            <span className="font-medium text-slate-700 truncate max-w-[200px] lg:max-w-[300px]">{doc.originalName}</span>
                            <span className="text-[11px] text-slate-400">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}</span>
                        </div>
                        </div>
                    </td>
                    <td className="p-4 text-slate-500 text-xs">{doc.owner?.name || 'Inconnu'}</td>
                    <td className="p-4 text-slate-500 font-mono text-xs">{formatFileSize(doc.size)}</td>
                    <td className="p-4">
                        <Badge variant="outline" className="font-normal text-slate-600 bg-white border-slate-200">{doc.category?.name || '-'}</Badge>
                    </td>
                    <td className="p-4 text-right pr-6"><ActionMenu doc={doc} /></td>
                    </tr>
                ))}
                </tbody>
            </table>
            )}
        </div>

        {/* Footer Fixe du tableau */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center shrink-0">
            <div className="flex gap-4">
            <span>Total: <strong>{allDocuments.length}</strong></span>
            <span>Affichés: <strong>{filteredDocs.length}</strong></span>
            </div>
            {selectedIds.length > 0 && (
            <span className="text-blue-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {selectedIds.length} élément(s) sélectionné(s)
            </span>
            )}
        </div>
      </div>

      {/* 4. MODAL ÉDITION */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
          <Card className="p-6 w-[400px] flex flex-col gap-5 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-4">
                <h3 className="text-lg font-semibold text-slate-800">Modifier le document</h3>
                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full" onClick={() => setEditingDoc(null)}><X className="w-4 h-4" /></Button>
            </div>
            <div className="space-y-4">
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">Catégorie</Label>
                <select className="w-full border-slate-200 rounded-md h-10 px-3 text-sm bg-white" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                  <option value="">Sélectionner</option>
                  {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">Tags</Label>
                <Input value={newTags} onChange={(e) => setNewTags(e.target.value)} placeholder="Ex: urgent, facture, 2024" className="h-10" />
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">Visibilité</Label>
                <select className="w-full border-slate-200 rounded-md h-10 px-3 text-sm bg-white" value={newVisibility} onChange={(e) => setNewVisibility(e.target.value as any)}>
                  <option value="private">🔒 Privé (Moi & Admin)</option>
                  <option value="public">🌍 Public (Tout le monde)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-2 pt-2">
              <Button variant="ghost" onClick={() => setEditingDoc(null)}>Annuler</Button>
              <Button onClick={handleUpdate} className="bg-blue-600 hover:bg-blue-700">Enregistrer les modifications</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}