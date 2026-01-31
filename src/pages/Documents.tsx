import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  AlertCircle
} from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { documentService, Document as DocumentType } from '@/services/document.service';
import { toast } from "sonner";
import { authService } from '@/services/authService';

// Import des sous-composants     
import { DocumentFilters } from '../components/documents/DocumentFilters';
import { DocumentTable } from '../components/documents/DocumentTable';  

export default function Documents() {
  const navigate = useNavigate();
  const location = useLocation();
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
  const [previewContent, setPreviewContent] = useState<string | null>(null);

  // États de modification
  const [newCategory, setNewCategory] = useState('');
  const [newVisibility, setNewVisibility] = useState<'private' | 'public'>('private');
  const [newTags, setNewTags] = useState('');
  const [newName, setNewName] = useState(''); // Nom sans extension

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
  // Correction : Utilisation de hasRole(['manager']) car isManager n'existe pas
  const isManager = authService.hasRole(['manager']);
  const canChangeVisibility = isAdmin || isManager;

  // Récupérer la recherche depuis les paramètres d'URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const searchParam = params.get('search');
    if (searchParam) {
      setSearchQuery(decodeURIComponent(searchParam));
    }
  }, [location.search]);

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
    setPreviewContent(null);
    try {
      const blob = await documentService.downloadFile(doc.id);
      const ext = doc.originalName?.split('.').pop()?.toLowerCase();
      
      if (['doc', 'docx'].includes(ext || '')) {
        // Pour les fichiers Word, convertir en HTML avec mammoth
        try {
          const { convertToHtml } = await import('mammoth');
          const arrayBuffer = await blob.arrayBuffer();
          const result = await convertToHtml({ arrayBuffer });
          setPreviewContent(result.value);
        } catch (error) {
          console.error('Erreur lors de la conversion du document Word', error);
          toast.error("Impossible de convertir le document Word");
          setPreviewDoc(null);
          setIsPreviewLoading(false);
          return;
        }
      } else if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
        // Pour les fichiers Excel/CSV, convertir en HTML avec xlsx
        try {
          const XLSX = await import('xlsx');
          const arrayBuffer = await blob.arrayBuffer();
          const workbook = XLSX.read(arrayBuffer, { type: 'array' });
          
          let htmlContent = '<div class="space-y-6">';
          
          workbook.SheetNames.forEach((sheetName, index) => {
            const worksheet = workbook.Sheets[sheetName];
            const html = XLSX.utils.sheet_to_html(worksheet);
            htmlContent += `
              <div>
                <h3 class="text-lg font-semibold mb-3 text-slate-800">${sheetName}</h3>
                <div class="overflow-x-auto">
                  ${html}
                </div>
              </div>
            `;
            if (index < workbook.SheetNames.length - 1) {
              htmlContent += '<hr class="my-6 border-slate-200" />';
            }
          });
          
          htmlContent += '</div>';
          setPreviewContent(htmlContent);
        } catch (error) {
          console.error('Erreur lors de la conversion du fichier Excel', error);
          toast.error("Impossible de convertir le fichier Excel");
          setPreviewDoc(null);
          setIsPreviewLoading(false);
          return;
        }
      } else {
        // Pour les autres types de fichiers, créer une URL blob
        const url = window.URL.createObjectURL(blob);
        if (previewUrl) window.URL.revokeObjectURL(previewUrl);
        setPreviewUrl(url);
      }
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
    setPreviewContent(null);
    setPreviewDoc(null);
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

    // PROTECTION EXTENSION : On récupère l'extension d'origine pour la recoller
    const lastDotIndex = editingDoc.originalName.lastIndexOf('.');
    const extension = lastDotIndex !== -1 ? editingDoc.originalName.substring(lastDotIndex) : '';
    const fullNewName = newName.trim() + extension;

    if (!newName.trim()) {
      return toast.error("Le nom ne peut pas être vide");
    }

    try {
      const updatePayload: any = { 
        originalName: fullNewName, 
        categoryId: newCategory, 
        tags: newTags 
      };

      // Seuls l'admin et le manager peuvent modifier la visibilité
      if (canChangeVisibility) {
        updatePayload.visibility = newVisibility;
      }

      await documentService.update(editingDoc.id, updatePayload);
      toast.success('Document mis à jour');
      fetchDocuments();
      setEditingDoc(null);
    } catch (error: any) { 
      const errorMsg = error.response?.data?.message || "Erreur lors de la mise à jour";
      toast.error(errorMsg); 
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
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')) return '/png/image.png';
    if (ext === 'pdf') return '/png/pdf.png';
    if (['doc', 'docx'].includes(ext || '')) return '/png/word.png';
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return '/png/excel.png';
    if (['ppt', 'pptx'].includes(ext || '')) return '/png/power point.png';
    if (['zip', 'rar', '7z', 'tar'].includes(ext || '')) return '/png/zip.png';
    return '/png/file.png';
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
          
          // PROTECTION EXTENSION : On isole le nom pour l'input
          const lastDotIndex = (doc.originalName || '').lastIndexOf('.');
          const nameWithoutExt = lastDotIndex !== -1 ? doc.originalName.substring(0, lastDotIndex) : doc.originalName;
          
          setNewName(nameWithoutExt);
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
              title: 'Supprimer les documents',
              description: `Êtes-vous sûr de vouloir mettre ce document à la corbeille ?`,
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
          }} className="text-red-600"><Trash2 className="w-4 h-4 mr-2" /> Supprimer</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="p-4 md:p-8 space-y-6 bg-slate-50/50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mes Documents</h1>
          <p className="text-slate-500 text-sm">Gérez et organisez vos fichiers en toute sécurité</p>
        </div>
        {isAdmin && (
<Button 
  onClick={() => navigate('/upload')} 
  className="bg-slate-900 hover:bg-black text-white shadow-md rounded-xl transition-all duration-200"
>
  <Upload className="w-4 h-4 mr-2" /> 
  Uploader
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
      <Card className="flex flex-col shadow-sm border-slate-200 bg-white overflow-hidden">
        <div className="p-2 border-b bg-white flex justify-between items-center sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('grid')} className="h-8 px-2">
              <LayoutGrid className="w-4 h-4 mr-1" /> Grille
            </Button>
            <Button variant={viewMode === 'table' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('table')} className="h-8 px-2">
              <Table2 className="w-4 h-4 mr-1" /> Liste
            </Button>
          </div>

          <div className="flex items-center gap-2 ml-auto mr-2">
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
            <div className="flex items-center gap-2 bg-blue-50 p-1 rounded-md border border-blue-100">
              <Button variant="ghost" size="sm" onClick={handleBulkDownload} className="h-7 text-xs"><Download className="w-3 h-3 mr-1" /> Télécharger</Button>
              <Button variant="ghost" size="sm" onClick={handleBulkArchive} className="h-7 text-xs text-orange-600"><Archive className="w-3 h-3 mr-1" /> Archiver</Button>
              {isAdmin && <Button variant="ghost" size="sm" onClick={handleBulkDelete} className="h-7 text-xs text-red-600"><Trash2 className="w-3 h-3 mr-1" /> Supprimer</Button>}
            </div>
          )}
        </div>

        <div className="overflow-auto custom-scrollbar max-h-[70vh] min-h-[400px]">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-sm">Chargement des documents...</p>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
              <div className="bg-slate-100 p-4 rounded-full mb-4"><Search className="w-8 h-8" /></div>
              <p className="font-medium text-slate-600">Aucun document trouvé</p>
              <p className="text-xs">Essayez de modifier vos filtres.</p>
            </div>
          ) : (
            <DocumentTable 
              documents={filteredDocs}
              viewMode={viewMode}
              selectedIds={selectedIds}
              toggleSelect={toggleSelect}
              toggleSelectAll={toggleSelectAll}
              handleView={handleView}
              formatFileSize={formatFileSize}
              getFileIcon={getFileIcon}
              ActionMenu={ActionMenu}
            />
          )}
        </div>
        
        <div className="px-4 py-2 bg-slate-50 border-t flex justify-between items-center text-xs text-slate-500">
          <span>{filteredDocs.length} document(s)</span>
          {selectedIds.length > 0 && <span className="text-blue-600 font-bold">{selectedIds.length} sélectionné(s)</span>}
        </div>
      </Card>

      {/* MODAL DE MODIFICATION */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <Card className="p-6 w-[400px] flex flex-col gap-4 shadow-2xl bg-white">
            <div className="flex justify-between items-center border-b pb-2">
                <h3 className="text-sm font-bold">Modifier le document</h3>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingDoc(null)}><X className="w-4 h-4" /></Button>
            </div>
            
            <div className="grid gap-3">
              <div className="grid gap-1">
                <Label className="text-xs">Nom du fichier</Label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} className="h-9" />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Catégorie</Label>
                <select className="w-full border rounded h-9 px-2 text-sm bg-white" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                  <option value="">Sans catégorie</option>
                  {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Tags</Label>
                <Input value={newTags} onChange={(e) => setNewTags(e.target.value)} className="h-9" placeholder="Tag 1, Tag 2..." />
              </div>
              {canChangeVisibility && (
  <div className="grid gap-1">
    <Label className="text-xs">Visibilité</Label>
    <div className="flex gap-4 pt-1">
        <label className="flex items-center text-xs gap-2 cursor-pointer">
            <input 
              type="radio" 
              checked={newVisibility === 'private'} 
              onChange={() => setNewVisibility('private')}
            /> Privé
        </label>
        <label className="flex items-center text-xs gap-2 cursor-pointer">
            <input 
              type="radio" 
              checked={newVisibility === 'public'} 
              onChange={() => setNewVisibility('public')}
            /> Public
        </label>
    </div>
  </div>
)}
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <Button size="sm" variant="outline" onClick={() => setEditingDoc(null)}>Annuler</Button>
              <Button size="sm" onClick={handleUpdate}>Enregistrer</Button>
            </div>
          </Card>
        </div>
      )}

      {/* APERÇU DOCUMENT */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[95vh] flex flex-col overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b bg-white z-10 shadow-sm">
                    <div className="flex items-center gap-3">
                        <img src={getFileIcon(previewDoc)} className="w-8 h-8 object-contain" alt="" />
                        <div>
                          <h3 className="font-semibold text-slate-800 truncate max-w-[200px] md:max-w-md">{previewDoc.originalName}</h3>
                          <p className="text-[10px] text-slate-400">{formatFileSize(previewDoc.size)}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => handleSingleDownload(previewDoc)}><Download className="w-4 h-4 mr-2" /> Télécharger</Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-500" onClick={closePreview}><X className="w-5 h-5" /></Button>
                    </div>
                </div>
                <div className="flex-1 bg-slate-200 relative overflow-auto custom-scrollbar flex items-center justify-center p-4">
                    {isPreviewLoading ? (
                        <div className="h-full w-full flex items-center justify-center bg-white/50 absolute inset-0 z-20"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>
                    ) : previewContent ? (
                        <div className="bg-white w-full h-full p-8 overflow-auto rounded-lg shadow-inner">
                            <style>{`
                              .preview-content table {
                                border-collapse: collapse;
                                width: 100%;
                                margin-bottom: 1rem;
                              }
                              .preview-content th {
                                background-color: #f0f3f8;
                                padding: 0.75rem;
                                text-align: left;
                                border: 1px solid #cbd5e1;
                                font-weight: 600;
                                color: #1e293b;
                              }
                              .preview-content td {
                                padding: 0.75rem;
                                border: 1px solid #e2e8f0;
                              }
                              .preview-content tr:nth-child(even) {
                                background-color: #f8fafc;
                              }
                              .preview-content h3 {
                                color: #1e293b;
                                font-weight: 600;
                                margin-bottom: 1rem;
                              }
                            `}</style>
                            <div 
                              className="preview-content prose prose-sm max-w-none" 
                              dangerouslySetInnerHTML={{ __html: previewContent }}
                            />
                        </div>
                    ) : previewUrl ? (
                        (() => {
                            const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                            if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
                                return (
                                    <div className="flex items-center justify-center min-w-full min-h-full p-8">
                                        <img src={previewUrl} alt={previewDoc.originalName} className="max-w-full max-h-full object-contain shadow-2xl bg-white p-2" />
                                    </div>
                                );
                            }
                            if (ext === 'pdf') {
                                return (
                                    <div className="w-full h-full flex items-center justify-center p-4">
                                      <iframe src={`${previewUrl}#toolbar=1`} className="w-full h-full border-none bg-white rounded-lg shadow-inner" title="Aperçu" />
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

      {/* ALERT DIALOG CONFIRMATION */}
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
