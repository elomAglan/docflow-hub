import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  MoreVertical, Edit, X, Archive, Loader2, Search,
  AlertCircle, ZoomIn, ZoomOut, Maximize
} from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { documentService, Document as DocumentType } from '@/services/document.service';
import { toast } from "sonner";
import { authService } from '@/services/authService';

// Import des sous-composants     
 import { DocumentFilters } from '../components/documents/DocumentFilters';
  import { DocumentTable } from '../components/documents//DocumentTable';  


export default function Documents() {
  const navigate = useNavigate();
  const { viewMode, setViewMode } = useDocumentStore();
  
  const [allDocuments, setAllDocuments] = useState<DocumentType[]>([]);
  const [allCategories, setAllCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('recent');
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // États pour la modification et la prévisualisation
  const [editingDoc, setEditingDoc] = useState<DocumentType | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentType | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const [newCategory, setNewCategory] = useState('');
  const [newVisibility, setNewVisibility] = useState<'private' | 'public'>('private');
  const [newTags, setNewTags] = useState('');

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
      if ((startDate || endDate) && doc.createdAt) {
        const docTime = new Date(doc.createdAt).setHours(0, 0, 0, 0);
        if (startDate) {
          const startTime = new Date(startDate).setHours(0, 0, 0, 0);
          matchesDate = docTime >= startTime;
        }
        if (matchesDate && endDate) {
          const endTime = new Date(endDate).setHours(23, 59, 59, 999);
          matchesDate = docTime <= endTime;
        }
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
    }).sort((a, b) => {
      if (sortBy === 'recent') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      if (sortBy === 'old') return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      if (sortBy === 'az') return (a.originalName || '').localeCompare(b.originalName || '');
      if (sortBy === 'za') return (b.originalName || '').localeCompare(a.originalName || '');
      return 0;
    });
  }, [allDocuments, searchQuery, categoryFilter, startDate, endDate, ownerFilter, sizeFilter, sortBy]);

  const hasActiveFilters = searchQuery !== '' || categoryFilter !== '' || startDate !== '' || endDate !== '' || ownerFilter !== '' || sizeFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('');
    setStartDate('');
    setEndDate('');
    setOwnerFilter('');
    setSizeFilter('all');
    setSortBy('recent');
  };

  /* ======================= ACTIONS ======================= */
  const handleView = async (doc: DocumentType) => {
    setPreviewDoc(doc);
    setIsPreviewLoading(true);
    setZoomLevel(1);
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
    for (const doc of docsToDownload) {
      try {
        const blob = await documentService.downloadFile(doc.id);
        downloadBlob(blob, doc.originalName || 'fichier');
        await new Promise(resolve => setTimeout(resolve, 500)); 
      } catch {
        toast.error(`Echec du téléchargement pour : ${doc.originalName}`);
      }
    }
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
      toast.error("Erreur lors de la mise à jour"); 
    }
  };

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  const toggleSelectAll = () => setSelectedIds(selectedIds.length === filteredDocs.length && filteredDocs.length > 0 ? [] : filteredDocs.map(d => d.id));

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${['B', 'Ko', 'Mo', 'Go', 'To'][i]}`;
  };

  const getFileIcon = (doc: DocumentType) => {
    const ext = doc.originalName?.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) return '/icons/image.png';
    if (ext === 'pdf') return '/icons/pdf.png';
    if (['doc', 'docx'].includes(ext || '')) return '/icons/word.png';
    if (['xls', 'xlsx'].includes(ext || '')) return '/icons/excel.png';
    return '/icons/file.png';
  };

  const ActionMenu = ({ doc }: { doc: DocumentType }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onClick={() => handleView(doc)}><Eye className="w-4 h-4 mr-2" /> Voir</DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSingleDownload(doc)}><Download className="w-4 h-4 mr-2" /> Télécharger</DropdownMenuItem>
        <DropdownMenuItem onClick={() => {
          setEditingDoc(doc);
          setNewCategory(doc.category?.id || '');
          setNewVisibility(doc.visibility || 'private');
          setNewTags(doc.tags?.join(', ') || '');
        }}><Edit className="w-4 h-4 mr-2" /> Modifier</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleArchive(doc.id)} className="text-orange-600"><Archive className="w-4 h-4 mr-2" /> Archiver</DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem onClick={() => {
            setConfirmDialog({
              isOpen: true,
              title: 'Supprimer le document',
              description: 'Voulez-vous vraiment supprimer ce document ?',
              onConfirm: async () => {
                try {
                  await documentService.delete(doc.id);
                  toast.success("Document supprimé");
                  fetchDocuments();
                } catch { toast.error("Erreur"); }
                finally { setConfirmDialog(prev => ({ ...prev, isOpen: false })); }
              }
            });
          }} className="text-red-600"><Trash2 className="w-4 h-4 mr-2" /> Supprimer</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex flex-col h-full gap-4 p-4 md:p-6 bg-slate-50/50">
      {/* 1. HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mes Documents</h1>
          <p className="text-slate-500 text-sm">Gérez et organisez vos fichiers en toute sécurité</p>
        </div>
        {isAdmin && (
          <Button onClick={() => navigate('/upload')} className="bg-blue-600 hover:bg-blue-700">
            <Upload className="w-4 h-4 mr-2" /> Uploader
          </Button>
        )}
      </div>

      {/* 2. FILTRES */}
      <DocumentFilters 
        searchQuery={searchQuery} setSearchQuery={setSearchQuery}
        ownerFilter={ownerFilter} setOwnerFilter={setOwnerFilter}
        startDate={startDate} setStartDate={setStartDate}
        endDate={endDate} setEndDate={setEndDate}
        categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
        sizeFilter={sizeFilter} setSizeFilter={setSizeFilter}
        allCategories={allCategories}
        hasActiveFilters={hasActiveFilters}
        resetFilters={resetFilters}
      />

      {/* 3. TABLE/GRID */}
      <Card className="flex-1 flex flex-col overflow-hidden shadow-sm border-slate-200">
        <div className="p-2 border-b bg-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('grid')} className="h-8 px-2">
              <LayoutGrid className="w-4 h-4 mr-1" /> Grille
            </Button>
            <Button variant={viewMode === 'table' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('table')} className="h-8 px-2">
              <Table2 className="w-4 h-4 mr-1" /> Liste
            </Button>
          </div>

          <div className="flex items-center gap-2 ml-auto mr-2">
            <span className="text-xs text-slate-500 hidden sm:inline">Trier par :</span>
            <select 
              className="h-8 rounded-md border border-input bg-white px-2 text-xs min-w-[120px] focus:ring-1 focus:ring-blue-500 outline-none"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="recent">Plus récent</option>
              <option value="old">Plus ancien</option>
              <option value="az">Nom (A - Z)</option>
              <option value="za">Nom (Z - A)</option>
            </select>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleBulkDownload} className="h-8 text-xs"><Download className="w-3 h-3 mr-1" /> Télécharger</Button>
              <Button variant="outline" size="sm" onClick={handleBulkArchive} className="h-8 text-xs text-orange-600"><Archive className="w-3 h-3 mr-1" /> Archiver</Button>
              {isAdmin && <Button variant="outline" size="sm" onClick={handleBulkDelete} className="h-8 text-xs text-red-600"><Trash2 className="w-3 h-3 mr-1" /> Supprimer</Button>}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto custom-scrollbar">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-sm">Chargement des documents...</p>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center">
              <div className="bg-slate-100 p-4 rounded-full mb-4"><Search className="w-8 h-8" /></div>
              <p className="font-medium">Aucun document trouvé</p>
              <p className="text-xs">Essayez de modifier vos filtres ou d'ajouter un fichier.</p>
            </div>
          ) : (
            <DocumentTable 
              documents={filteredDocs}
              viewMode={viewMode}
              selectedIds={selectedIds}
              toggleSelect={toggleSelect}
              toggleSelectAll={toggleSelectAll}
              handleView={handleView}
              getFileIcon={getFileIcon}
              formatFileSize={formatFileSize}
              ActionMenu={ActionMenu}
            />
          )}
        </div>
        
        <div className="px-4 py-2 bg-slate-50 border-t flex justify-between items-center text-xs text-slate-500 h-9">
          <span>{filteredDocs.length} document(s)</span>
          {selectedIds.length > 0 && <span className="text-blue-600 font-bold">{selectedIds.length} sélectionné(s)</span>}
        </div>
      </Card>

      {/* MODALS (Edit, Preview, Confirm) - Gardées ici pour simplifier la gestion d'état complexe */}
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
                    <div className="flex items-center bg-slate-100 rounded-lg p-1 gap-1 border">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('out')}><ZoomOut className="w-4 h-4" /></Button>
                        <span className="text-xs font-mono w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('in')}><ZoomIn className="w-4 h-4" /></Button>
                        <div className="w-px h-4 bg-slate-300 mx-1" />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('reset')}><Maximize className="w-4 h-4" /></Button>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => handleSingleDownload(previewDoc)}><Download className="w-4 h-4 mr-2" /> Télécharger</Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-500" onClick={closePreview}><X className="w-5 h-5" /></Button>
                    </div>
                </div>
                <div className="flex-1 bg-slate-200 relative overflow-auto custom-scrollbar flex items-center justify-center p-4">
                    {isPreviewLoading ? (
                        <div className="h-full w-full flex items-center justify-center bg-white/50 absolute inset-0 z-20"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>
                    ) : previewUrl ? (
                        (() => {
                            const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                            if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
                                return (
                                    <div className="transition-all duration-200 flex items-center justify-center min-w-full min-h-full p-8" style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}>
                                        <img src={previewUrl} alt={previewDoc.originalName} className="max-w-full max-h-full object-contain shadow-2xl bg-white p-2" />
                                    </div>
                                );
                            }
                            if (ext === 'pdf') {
                                return (
                                    <div className="w-full h-full flex items-center justify-center p-4">
                                      <iframe src={`${previewUrl}#toolbar=1&zoom=${zoomLevel * 100}`} className="w-full h-full border-none bg-white rounded-lg shadow-inner" style={{ zoom: zoomLevel }} title="Aperçu" />
                                    </div>
                                );
                            }
                            return (
                                <div className="h-full w-full flex flex-col items-center justify-center bg-white p-8 text-center max-w-2xl mx-auto rounded-xl">
                                    <div className="bg-orange-50 p-6 rounded-full mb-4"><AlertCircle className="w-12 h-12 text-orange-500" /></div>
                                    <h4 className="text-lg font-bold text-slate-900 mb-2">Prévisualisation indisponible</h4>
                                    <Button onClick={() => handleSingleDownload(previewDoc)} className="bg-blue-600">Télécharger pour consulter</Button>
                                </div>
                            );
                        })()
                    ) : null}
                </div>
            </div>
        </div>
      )}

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
