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
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { 
  Upload, LayoutGrid, Table2, Download, Trash2, Eye,
  MoreVertical, Edit, X, Search, Archive, Loader2,
  Calendar, User, HardDrive // 🔹 Ajout des icônes pour les filtres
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

  // 🔹 TOUS LES FILTRES
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');     // 🔹 Nouveau
  const [ownerFilter, setOwnerFilter] = useState('');   // 🔹 Nouveau
  const [sizeFilter, setSizeFilter] = useState<string>('all'); // 🔹 Nouveau
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // 🔹 États pour la modification
  const [editingDoc, setEditingDoc] = useState<DocumentType | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [newVisibility, setNewVisibility] = useState<'private' | 'public'>('private');
  const [newTags, setNewTags] = useState('');

  const isAdmin = authService.isAdmin();

  /* ======================= DATA FETCH ======================= */
  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const docs = await documentService.getAll();
      setAllDocuments(docs);
      setSelectedIds([]); 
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

  /* ======================= FILTRAGE COMPLET ======================= */
  const filteredDocs = useMemo(() => {
    return allDocuments.filter(doc => {
      // 1. Recherche Textuelle
      const matchesSearch = !searchQuery || 
        doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      // 2. Catégorie
      const matchesCategory = !categoryFilter || doc.category?.id === categoryFilter;

      // 3. Date (Nouveau)
      const matchesDate = !dateFilter || (doc.createdAt && doc.createdAt.startsWith(dateFilter));

      // 4. Propriétaire (Nouveau)
      const matchesOwner = !ownerFilter || doc.owner?.name?.toLowerCase().includes(ownerFilter.toLowerCase());

      // 5. Taille (Nouveau)
      let matchesSize = true;
      if (sizeFilter !== 'all') {
        const sizeInMB = (doc.size || 0) / (1024 * 1024);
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
  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  const toggleSelectAll = () => setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));

  const handleBulkArchive = async () => {
    if (!confirm(`Archiver ces ${selectedIds.length} documents ?`)) return;
    try {
        await Promise.all(selectedIds.map(id => documentService.archive(id)));
        toast.success(`${selectedIds.length} documents archivés`);
        fetchDocuments();
    } catch {
        toast.error("Erreur lors de l'archivage groupé");
    }
  };

  const handleBulkDownload = async () => {
    toast.info("Préparation du téléchargement...");
    const docsToDownload = allDocuments.filter(d => selectedIds.includes(d.id));
    try {
      for (const doc of docsToDownload) {
        const blob = await documentService.downloadFile(doc.id);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', doc.originalName || 'fichier');
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch { toast.error("Erreur de téléchargement"); }
  };

  const handleBulkDelete = async () => {
    if (!isAdmin) return toast.error("Droits insuffisants");
    if (!confirm(`Mettre ces ${selectedIds.length} documents à la corbeille ?`)) return;

    try {
      await Promise.all(selectedIds.map(id => documentService.delete(id)));
      toast.success("Documents supprimés");
      fetchDocuments();
    } catch { toast.error("Erreur lors de la suppression"); }
  };

  const handleArchive = async (id: string) => {
    try { 
        await documentService.archive(id); 
        toast.success("Document archivé"); 
        fetchDocuments(); 
    } catch { toast.error("Erreur lors de l'archivage"); }
  };

  const handleUpdate = async () => {
    if (!editingDoc) return;
    try {
      await documentService.update(editingDoc.id, { 
        categoryId: newCategory, visibility: newVisibility, tags: newTags 
      });
      toast.success('Document mis à jour');
      fetchDocuments();
      setEditingDoc(null);
    } catch { toast.error("Erreur lors de la mise à jour"); }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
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
        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-slate-100">
          <MoreVertical className="w-4 h-4 text-slate-500" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => window.open(doc.url, '_blank')}><Eye className="mr-2 h-4 w-4" /> Voir</DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleBulkDownload()}><Download className="mr-2 h-4 w-4" /> Télécharger</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleArchive(doc.id)} className="text-orange-600 focus:text-orange-700 focus:bg-orange-50">
            <Archive className="mr-2 h-4 w-4" /> Archiver
        </DropdownMenuItem>
        {isAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => {
                setEditingDoc(doc);
                setNewCategory(doc.category?.id || '');
                setNewVisibility(doc.visibility || 'private');
                setNewTags(doc.tags ? doc.tags.join(', ') : '');
            }}><Edit className="mr-2 h-4 w-4" /> Modifier</DropdownMenuItem>
            <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-600" onClick={() => handleBulkDelete()}>
                <Trash2 className="mr-2 h-4 w-4" /> Supprimer
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-50px)] overflow-hidden p-4 space-y-3 bg-slate-50/30">
      
      {/* 1. HEADER (Titre + Bouton Upload) */}
      <div className="shrink-0 flex items-center justify-between pb-2">
        <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Documents</h1>
            <p className="text-sm text-slate-500 mt-1">Gérez vos fichiers actifs et organisez votre espace.</p>
        </div>
        
        {isAdmin && (
            <Button onClick={() => navigate('/upload')} className="bg-blue-600 hover:bg-blue-700 shadow-sm">
                <Upload className="w-4 h-4 mr-2" /> Uploader
            </Button>
        )}
      </div>

      {/* 2. BARRE D'OUTILS ET FILTRES */}
      <Card className="shrink-0 shadow-sm border-slate-200">
        <CardContent className="p-3">
            
            {/* LIGNE 1 : Les 4 principaux filtres */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-3">
                {/* Recherche */}
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input className="pl-9 h-9 bg-white" placeholder="Rechercher..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                </div>
                {/* Propriétaire */}
                <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input className="pl-9 h-9 bg-white" placeholder="Propriétaire..." value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} />
                </div>
                {/* Date */}
                <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input type="date" className="pl-9 h-9 bg-white" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
                </div>
                {/* Taille */}
                <div className="relative">
                    <HardDrive className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <select className="pl-9 w-full h-9 rounded-md border border-input bg-white text-sm" value={sizeFilter} onChange={(e) => setSizeFilter(e.target.value)}>
                        <option value="all">Toutes les tailles</option>
                        <option value="small">Petit (&lt; 1 Mo)</option>
                        <option value="medium">Moyen (1 - 10 Mo)</option>
                        <option value="large">Gros (&gt; 10 Mo)</option>
                    </select>
                </div>
            </div>

            {/* LIGNE 2 : Catégorie + Reset + Actions */}
            <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-2 gap-4">
                <div className="flex items-center gap-2 flex-1">
                    <select className="h-9 rounded-md border border-input bg-white px-3 text-sm min-w-[180px]" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                        <option value="">Toutes les catégories</option>
                        {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                    {hasActiveFilters && (
                        <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-slate-600">
                            <X className="w-4 h-4 mr-1" /> Effacer
                        </Button>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {/* Actions de masse */}
                    {selectedIds.length > 0 ? (
                        <div className="flex items-center gap-1 bg-blue-600 text-white px-2 py-1 rounded-md shadow-md animate-in fade-in slide-in-from-left-2">
                            <span className="text-xs font-bold px-2 border-r border-blue-500 mr-1">{selectedIds.length}</span>
                            <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-blue-500 hover:text-white" onClick={handleBulkDownload}>
                                <Download className="w-3.5 h-3.5 mr-1" /> DL
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-blue-500 hover:text-white" onClick={handleBulkArchive}>
                                <Archive className="w-3.5 h-3.5 mr-1" /> Arch
                            </Button>
                            {isAdmin && (
                                <Button variant="ghost" size="sm" className="h-7 text-red-200 hover:bg-red-600 hover:text-white" onClick={handleBulkDelete}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            )}
                            <Button variant="ghost" size="sm" className="h-7 w-6 p-0 hover:bg-blue-500 text-blue-200" onClick={() => setSelectedIds([])}><X className="w-4 h-4" /></Button>
                        </div>
                    ) : (
                        <span className="text-xs text-slate-400 italic hidden sm:block">Sélectionnez des fichiers...</span>
                    )}

                    {/* Switcher Vue */}
                    <div className="flex bg-slate-100 p-0.5 rounded-md border">
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className={`h-7 w-8 p-0 ${viewMode === 'table' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`} 
                            onClick={() => setViewMode('table')}
                        >
                            <Table2 className="w-4 h-4" />
                        </Button>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className={`h-7 w-8 p-0 ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`} 
                            onClick={() => setViewMode('grid')}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>

      {/* 3. TABLEAU */}
      <div className="flex-1 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col min-h-0">
        <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200">
            {loading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-blue-600" />
                Chargement...
            </div>
            ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3">
                <Upload className="w-16 h-16 opacity-10" />
                <p className="text-sm font-medium">Aucun document ne correspond à vos filtres</p>
                <Button variant="outline" size="sm" onClick={resetFilters}>Réinitialiser</Button>
            </div>
            ) : viewMode === 'grid' ? (
            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 p-4">
                {filteredDocs.map((doc) => (
                <Card key={doc.id} className={`group flex flex-col overflow-hidden shadow-none border-slate-200 hover:border-blue-400 transition-all ${selectedIds.includes(doc.id) ? 'ring-2 ring-blue-500' : ''}`}>
                    <div className="aspect-square bg-slate-50 flex items-center justify-center p-6 relative">
                        <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                        </div>
                        <img src={getPreviewUrl(doc)} alt="" className="w-12 h-12 object-contain drop-shadow-sm" />
                        <div className="absolute top-1 right-1"><ActionMenu doc={doc} /></div>
                    </div>
                    <CardContent className="p-2 border-t bg-white">
                        <h3 className="text-xs font-semibold text-slate-700 truncate">{doc.originalName}</h3>
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-[10px] text-slate-400">{formatFileSize(doc.size)}</span>
                            <Badge variant="secondary" className="text-[9px] h-4 px-1 bg-slate-100">{doc.category?.name || 'Autre'}</Badge>
                        </div>
                    </CardContent>
                </Card>
                ))}
            </div>
            ) : (
            <table className="w-full text-left border-separate border-spacing-0 text-sm">
                <thead className="bg-slate-50 sticky top-0 z-20 shadow-[0_1px_0_rgba(0,0,0,0.05)]">
                <tr>
                    <th className="p-2 pl-4 w-10 border-b"><Checkbox checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} onCheckedChange={toggleSelectAll} /></th>
                    <th className="p-2 border-b font-semibold text-slate-600">Nom</th>
                    <th className="p-2 border-b font-semibold text-slate-600 hidden md:table-cell">Catégorie</th>
                    <th className="p-2 border-b font-semibold text-slate-600 hidden md:table-cell">Taille</th>
                    <th className="p-2 border-b font-semibold text-slate-600 hidden lg:table-cell">Date</th>
                    <th className="p-2 pr-4 border-b text-right">Actions</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDocs.map((doc) => (
                    <tr key={doc.id} className={`group hover:bg-slate-50/80 transition-colors ${selectedIds.includes(doc.id) ? 'bg-blue-50/30' : ''}`}>
                    <td className="p-2 pl-4 text-center">
                        <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                    </td>
                    <td className="p-2">
                        <div className="flex items-center gap-3">
                        <img src={getPreviewUrl(doc)} className="w-6 h-6 object-contain shrink-0" alt="" />
                        <div className="flex flex-col min-w-0">
                            <span className="font-medium text-slate-700 truncate max-w-[200px] text-xs md:text-sm">{doc.originalName}</span>
                            {doc.tags && doc.tags.length > 0 && (
                                <div className="flex gap-1 mt-0.5 md:hidden">
                                    <span className="text-[9px] bg-slate-100 px-1 rounded text-slate-500">{doc.category?.name}</span>
                                </div>
                            )}
                        </div>
                        </div>
                    </td>
                    <td className="p-2 hidden md:table-cell"><Badge variant="outline" className="font-normal text-xs py-0 h-5 border-slate-200">{doc.category?.name}</Badge></td>
                    <td className="p-2 hidden md:table-cell text-xs text-slate-500 font-mono">{formatFileSize(doc.size)}</td>
                    <td className="p-2 hidden lg:table-cell text-xs text-slate-500">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}</td>
                    <td className="p-2 pr-4 text-right"><ActionMenu doc={doc} /></td>
                    </tr>
                ))}
                </tbody>
            </table>
            )}
        </div>
        
        <div className="px-4 py-2 bg-slate-50 border-t flex justify-between items-center text-xs text-slate-500 shrink-0 h-9">
            <span>{filteredDocs.length} document(s)</span>
            {selectedIds.length > 0 && <span className="text-blue-600 font-bold">{selectedIds.length} sélectionné(s)</span>}
        </div>
      </div>

      {/* MODAL EDIT */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
          <Card className="p-6 w-[400px] flex flex-col gap-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
                <h3 className="text-sm font-bold">Modifier le document</h3>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingDoc(null)}><X className="w-4 h-4" /></Button>
            </div>
            <div className="space-y-3">
              <div className="grid gap-1">
                <Label className="text-xs">Catégorie</Label>
                <select className="w-full border rounded h-9 px-2 text-sm bg-white" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                  {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Tags</Label>
                <Input value={newTags} onChange={(e) => setNewTags(e.target.value)} className="h-9" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <Button size="sm" variant="outline" onClick={() => setEditingDoc(null)}>Annuler</Button>
              <Button size="sm" onClick={handleUpdate}>Enregistrer</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}