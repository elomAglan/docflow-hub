import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Upload, LayoutGrid, Table2, Download, Trash2, Eye,
  MoreVertical, Edit, X, Search, Archive, Loader2,
  Calendar, User, HardDrive, AlertCircle, ZoomIn, ZoomOut, Maximize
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

  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // États pour la modification et la prévisualisation
  const [editingDoc, setEditingDoc] = useState<DocumentType | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentType | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1); // 1 = 100%

  const [newCategory, setNewCategory] = useState('');
  const [newVisibility, setNewVisibility] = useState<'private' | 'public'>('private');
  const [newTags, setNewTags] = useState('');

  // État pour la modal de confirmation
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => Promise<void> | void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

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

  useEffect(() => {
    return () => {
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  /* ======================= FILTRAGE ======================= */
  const filteredDocs = useMemo(() => {
    return allDocuments.filter(doc => {
      const matchesSearch = !searchQuery || 
        (doc.originalName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (doc.tags || []).some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = !categoryFilter || doc.category?.id === categoryFilter;

      let matchesDate = true;
      if (dateFilter && doc.createdAt) {
        const docDate = new Date(doc.createdAt).toISOString().split('T')[0];
        matchesDate = docDate === dateFilter;
      }

      const matchesOwner = !ownerFilter || 
        (doc.owner?.name || '').toLowerCase().includes(ownerFilter.toLowerCase());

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
  
  const handleView = async (doc: DocumentType) => {
    setPreviewDoc(doc);
    setIsPreviewLoading(true);
    setZoomLevel(1); // Reset zoom à l'ouverture

    try {
      const blob = await documentService.downloadFile(doc.id);
      const url = window.URL.createObjectURL(blob);
      
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
    } catch (error) {
      toast.error("Impossible de charger la prévisualisation");
      setPreviewDoc(null);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewDoc(null);
  };

  const handleZoom = (type: 'in' | 'out' | 'reset') => {
    if (type === 'in') setZoomLevel(prev => Math.min(prev + 0.2, 3));
    if (type === 'out') setZoomLevel(prev => Math.max(prev - 0.2, 0.5));
    if (type === 'reset') setZoomLevel(1);
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleSingleDownload = async (doc: DocumentType) => {
    try {
      toast.info(`Téléchargement de ${doc.originalName}...`);
      const blob = await documentService.downloadFile(doc.id);
      downloadBlob(blob, doc.originalName || 'fichier');
    } catch {
      toast.error("Erreur lors du téléchargement");
    }
  };

  const handleBulkDownload = async () => {
    if (selectedIds.length === 0) return;
    toast.info("Préparation du téléchargement groupé...");
    const docsToDownload = allDocuments.filter(d => selectedIds.includes(d.id));
    let successCount = 0;

    for (const doc of docsToDownload) {
      try {
        const blob = await documentService.downloadFile(doc.id);
        downloadBlob(blob, doc.originalName || 'fichier');
        successCount++;
        await new Promise(resolve => setTimeout(resolve, 500)); 
      } catch {
        toast.error(`Echec du téléchargement pour : ${doc.originalName}`);
      }
    }
    if (successCount > 0) toast.success(`${successCount} fichiers téléchargés.`);
  };

  const handleBulkArchive = async () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Archiver les documents',
      description: `Êtes-vous sûr de vouloir archiver ces ${selectedIds.length} documents ?`,
      onConfirm: async () => {
        try {
            await Promise.all(selectedIds.map(id => documentService.archive(id)));
            toast.success(`${selectedIds.length} documents archivés`);
            fetchDocuments();
            setSelectedIds([]);
        } catch {
            toast.error("Erreur lors de l'archivage groupé");
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleBulkDelete = async () => {
    if (!isAdmin) return toast.error("Droits insuffisants");
    setConfirmDialog({
      isOpen: true,
      title: 'Supprimer les documents',
      description: `Êtes-vous sûr de vouloir mettre ces ${selectedIds.length} documents à la corbeille ?`,
      onConfirm: async () => {
        try {
          await Promise.all(selectedIds.map(id => documentService.delete(id)));
          toast.success("Documents supprimés");
          fetchDocuments();
          setSelectedIds([]);
        } catch { 
          toast.error("Erreur lors de la suppression"); 
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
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
        categoryId: newCategory, 
        visibility: newVisibility, 
        tags: newTags 
      });
      toast.success('Document mis à jour');
      fetchDocuments();
      setEditingDoc(null);
    } catch (error) { 
      console.error(error);
      toast.error("Erreur lors de la mise à jour"); 
    }
  };

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  const toggleSelectAll = () => setSelectedIds(selectedIds.length === filteredDocs.length && filteredDocs.length > 0 ? [] : filteredDocs.map(d => d.id));

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
  };

  const getFileIcon = (doc: DocumentType) => {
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
        <DropdownMenuItem onClick={() => handleView(doc)}>
            <Eye className="mr-2 h-4 w-4" /> Voir
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSingleDownload(doc)}>
            <Download className="mr-2 h-4 w-4" /> Télécharger
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleArchive(doc.id)} className="text-orange-600">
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
            <DropdownMenuItem className="text-red-600" onClick={() => {
                setConfirmDialog({
                  isOpen: true,
                  title: 'Supprimer le document',
                  description: `Êtes-vous sûr de vouloir supprimer "${doc.originalName}" ? Cette action est irréversible.`,
                  onConfirm: async () => {
                    try {
                      await documentService.delete(doc.id);
                      toast.success("Document supprimé");
                      fetchDocuments();
                    } catch {
                      toast.error("Erreur lors de la suppression");
                    } finally {
                      setConfirmDialog(prev => ({ ...prev, isOpen: false }));
                    }
                  }
                });
            }}>
                <Trash2 className="mr-2 h-4 w-4" /> Supprimer
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-50px)] overflow-hidden p-4 space-y-3 bg-slate-50/30">
      
      {/* 1. HEADER */}
      <div className="shrink-0 flex items-center justify-between pb-2">
        <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Documents</h1>
            <p className="text-sm text-slate-500 mt-1">Gérez vos fichiers actifs et organisez votre espace.</p>
        </div>
        {isAdmin && (
            <Button onClick={() => navigate('/upload')} className="bg-blue-600 hover:bg-blue-700">
                <Upload className="w-4 h-4 mr-2" /> Uploader
            </Button>
        )}
      </div>

      {/* 2. BARRE D'OUTILS ET FILTRES */}
      <Card className="shrink-0 shadow-sm border-slate-200">
        <CardContent className="p-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-3">
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input className="pl-9 h-9 bg-white" placeholder="Nom ou tag..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                </div>
                <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input className="pl-9 h-9 bg-white" placeholder="Propriétaire..." value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} />
                </div>
                <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input type="date" className="pl-9 h-9 bg-white" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
                </div>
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
                    {selectedIds.length > 0 ? (
                        <div className="flex items-center gap-1 bg-blue-600 text-white px-2 py-1 rounded-md shadow-md">
                            <span className="text-xs font-bold px-2 border-r border-blue-500 mr-1">{selectedIds.length}</span>
                            <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-blue-500" onClick={handleBulkDownload}>
                                <Download className="w-3.5 h-3.5 mr-1" /> DL
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-blue-500" onClick={handleBulkArchive}>
                                <Archive className="w-3.5 h-3.5 mr-1" /> Arch
                            </Button>
                            {isAdmin && (
                                <Button variant="ghost" size="sm" className="h-7 text-red-200 hover:bg-red-600 hover:text-white" onClick={handleBulkDelete}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            )}
                            <Button variant="ghost" size="sm" className="h-7 w-6 p-0 hover:bg-blue-500" onClick={() => setSelectedIds([])}><X className="w-4 h-4" /></Button>
                        </div>
                    ) : (
                        <span className="text-xs text-slate-400 italic hidden sm:block">Sélectionnez des fichiers...</span>
                    )}

                    <div className="flex bg-slate-100 p-0.5 rounded-md border">
                        <Button variant="ghost" size="sm" className={`h-7 w-8 p-0 ${viewMode === 'table' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`} onClick={() => setViewMode('table')}>
                            <Table2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className={`h-7 w-8 p-0 ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`} onClick={() => setViewMode('grid')}>
                            <LayoutGrid className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>

      {/* 3. LISTE DES DOCUMENTS */}
      <div className="flex-1 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col min-h-0">
        <div className="overflow-y-auto flex-1">
            {loading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-blue-600" />
                Chargement...
            </div>
            ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3">
                <Search className="w-16 h-16 opacity-10" />
                <p className="text-sm font-medium">Aucun document trouvé</p>
                <Button variant="outline" size="sm" onClick={resetFilters}>Réinitialiser</Button>
            </div>
            ) : viewMode === 'grid' ? (
            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 p-4">
                {filteredDocs.map((doc) => (
                <Card key={doc.id} className={`group flex flex-col overflow-hidden transition-all ${selectedIds.includes(doc.id) ? 'ring-2 ring-blue-500' : ''}`}>
                    <div className="aspect-square bg-slate-50 flex items-center justify-center p-6 relative">
                        <div className={`absolute top-2 left-2 z-10 ${selectedIds.includes(doc.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                        </div>
                        <img src={getFileIcon(doc)} alt="" className="w-12 h-12 object-contain transition-transform group-hover:scale-110" />
                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100"><ActionMenu doc={doc} /></div>
                    </div>
                    <CardContent className="p-2 border-t bg-white cursor-pointer" onClick={() => handleView(doc)}>
                        <h3 className="text-xs font-semibold text-slate-700 truncate" title={doc.originalName}>{doc.originalName}</h3>
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-[10px] text-slate-400">{formatFileSize(doc.size)}</span>
                            <Badge variant="secondary" className="text-[9px] h-4 px-1">{doc.category?.name || 'Autre'}</Badge>
                        </div>
                    </CardContent>
                </Card>
                ))}
            </div>
            ) : (
            <table className="w-full text-left border-separate border-spacing-0 text-sm">
                <thead className="bg-slate-50 sticky top-0 z-20">
                <tr>
                    <th className="p-2 pl-4 w-10 border-b"><Checkbox checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} onCheckedChange={toggleSelectAll} /></th>
                    <th className="p-2 border-b font-semibold">Nom</th>
                    <th className="p-2 border-b font-semibold hidden md:table-cell">Catégorie</th>
                    <th className="p-2 border-b font-semibold hidden md:table-cell">Taille</th>
                    <th className="p-2 border-b font-semibold hidden lg:table-cell">Propriétaire</th>
                    <th className="p-2 border-b font-semibold hidden lg:table-cell">Date</th>
                    <th className="p-2 pr-4 border-b text-right">Actions</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDocs.map((doc) => (
                    <tr key={doc.id} className={`group hover:bg-slate-50/80 transition-colors ${selectedIds.includes(doc.id) ? 'bg-blue-50/30' : ''}`}>
                    <td className="p-2 pl-4 text-center">
                        <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                    </td>
                    <td className="p-2 cursor-pointer" onClick={() => handleView(doc)}>
                        <div className="flex items-center gap-3">
                        <img src={getFileIcon(doc)} className="w-6 h-6 object-contain shrink-0" alt="" />
                        <span className="font-medium text-slate-700 truncate max-w-[200px] text-xs md:text-sm" title={doc.originalName}>{doc.originalName}</span>
                        </div>
                    </td>
                    <td className="p-2 hidden md:table-cell"><Badge variant="outline" className="font-normal text-xs">{doc.category?.name || '-'}</Badge></td>
                    <td className="p-2 hidden md:table-cell text-xs text-slate-500">{formatFileSize(doc.size)}</td>
                    <td className="p-2 hidden lg:table-cell text-xs text-slate-500">{doc.owner?.name || '-'}</td>
                    <td className="p-2 hidden lg:table-cell text-xs text-slate-500">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}</td>
                    <td className="p-2 pr-4 text-right"><ActionMenu doc={doc} /></td>
                    </tr>
                ))}
                </tbody>
            </table>
            )}
        </div>
        
        <div className="px-4 py-2 bg-slate-50 border-t flex justify-between items-center text-xs text-slate-500 h-9">
            <span>{filteredDocs.length} document(s)</span>
            {selectedIds.length > 0 && <span className="text-blue-600 font-bold">{selectedIds.length} sélectionné(s)</span>}
        </div>
      </div>

      {/* MODAL EDIT */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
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
                <Input value={newTags} onChange={(e) => setNewTags(e.target.value)} className="h-9" placeholder="Tag 1, Tag 2..." />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Visibilité</Label>
                <div className="flex gap-4 pt-1">
                    <label className="flex items-center text-xs gap-2">
                        <input type="radio" checked={newVisibility === 'private'} onChange={() => setNewVisibility('private')} /> Privé
                    </label>
                    <label className="flex items-center text-xs gap-2">
                        <input type="radio" checked={newVisibility === 'public'} onChange={() => setNewVisibility('public')} /> Public
                    </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <Button size="sm" variant="outline" onClick={() => setEditingDoc(null)}>Annuler</Button>
              <Button size="sm" onClick={handleUpdate}>Enregistrer</Button>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL DE PREVISUALISATION AVEC ZOOM */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[95vh] flex flex-col overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b bg-white z-10 shadow-sm">
                    <div className="flex items-center gap-3">
                        <img src={getFileIcon(previewDoc)} className="w-6 h-6 object-contain" alt="" />
                        <div>
                          <h3 className="font-semibold text-slate-800 truncate max-w-[200px] md:max-w-md">{previewDoc.originalName}</h3>
                          <p className="text-[10px] text-slate-400">{formatFileSize(previewDoc.size)}</p>
                        </div>
                    </div>
                    
                    {/* BARRE D'OUTILS ZOOM */}
                    <div className="flex items-center bg-slate-100 rounded-lg p-1 gap-1 border">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('out')}>
                            <ZoomOut className="w-4 h-4" />
                        </Button>
                        <span className="text-xs font-mono w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('in')}>
                            <ZoomIn className="w-4 h-4" />
                        </Button>
                        <div className="w-px h-4 bg-slate-300 mx-1" />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('reset')}>
                            <Maximize className="w-4 h-4" />
                        </Button>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => handleSingleDownload(previewDoc)}>
                            <Download className="w-4 h-4 mr-2" /> Télécharger
                        </Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-500" onClick={closePreview}>
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                </div>

                <div className="flex-1 bg-slate-200 relative overflow-auto custom-scrollbar flex items-center justify-center p-4">
                    {isPreviewLoading ? (
                        <div className="h-full w-full flex items-center justify-center bg-white/50 absolute inset-0 z-20">
                            <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                        </div>
                    ) : previewUrl ? (
                        (() => {
                            const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                            
                            // Images (Zoomable via transform)
                            if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
                                return (
                                    <div className="transition-all duration-200 flex items-center justify-center min-w-full min-h-full p-8"
                                         style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}>
                                        <img 
                                          src={previewUrl} 
                                          alt={previewDoc.originalName} 
                                          className="max-w-full max-h-full object-contain shadow-2xl bg-white p-2" 
                                        />
                                    </div>
                                );
                            }

                            // PDF (Zoomable via CSS Zoom ou API native)
                            if (ext === 'pdf') {
                                return (
                                    <div className="w-full h-full flex items-center justify-center p-4">
                                      <iframe 
                                          src={`${previewUrl}#toolbar=1&zoom=${zoomLevel * 100}`} 
                                          className="w-full h-full border-none bg-white rounded-lg shadow-inner"
                                          style={{ zoom: zoomLevel }} // Zoom fallback
                                          title="Aperçu du document"
                                      />
                                    </div>
                                );
                            }

                            // Fallback
                            return (
                                <div className="h-full w-full flex flex-col items-center justify-center bg-white p-8 text-center max-w-2xl mx-auto rounded-xl">
                                    <div className="bg-orange-50 p-6 rounded-full mb-4">
                                        <AlertCircle className="w-12 h-12 text-orange-500" />
                                    </div>
                                    <h4 className="text-lg font-bold text-slate-900 mb-2">Prévisualisation indisponible</h4>
                                    <p className="text-slate-500 mb-6">
                                        Les fichiers de type <strong>.{ext}</strong> ne peuvent pas être lus directement.
                                    </p>
                                    <Button onClick={() => handleSingleDownload(previewDoc)} className="bg-blue-600">
                                        Télécharger pour consulter
                                    </Button>
                                </div>
                            );
                        })()
                    ) : null}
                </div>
            </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG MODAL */}
      <AlertDialog open={confirmDialog.isOpen} onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, isOpen: open }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmDialog.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDialog.onConfirm}>Confirmer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}