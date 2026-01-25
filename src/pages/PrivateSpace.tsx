import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Lock, Search, MoreVertical, Download, Trash2, FilePlus,
  Loader2, X, HardDrive, Eye, ZoomIn, ZoomOut, Save,
  Share2, Printer, Info, RotateCcw
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

import {
  personalDocumentsService,
  DocumentItem,
  getFileIcon,
} from "@/services/personalDocuments.service";
import { toast } from "sonner";

const CATEGORIES = [
  "Documents personnels", "Identité", "Santé", "Banque & Paiements",
  "Factures", "Contrats", "Assurances", "Logement",
  "Travail & Études", "Voyages", "Photos & Médias", "Sauvegardes", "Autres",
];

const INITIAL_FILTERS = {
  search: "",
  category: "",
  startDate: "",
  endDate: "",
};

const PrivateSpace: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // --- ÉTATS FILTRES REGROUPÉS ---
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  // --- ÉTATS MODALS & PRÉVISUALISATION ---
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; id: string | null; bulk: boolean }>({
    open: false, id: null, bulk: false
  });
  
  const [preview, setPreview] = useState<{
    doc: DocumentItem | null;
    url: string | null;
    loading: boolean;
    zoom: number;
    editMode: boolean;
  }>({
    doc: null, url: null, loading: false, zoom: 1, editMode: false
  });

  const [editForm, setEditForm] = useState({ originalName: "", category: "", description: "" });

  // --- ÉTATS UPLOAD ---
  const [uploadState, setUploadState] = useState({
    files: [] as File[],
    category: "",
    description: "",
    isUploading: false,
    progress: 0
  });

  const token = localStorage.getItem("token") || "";

  /* ======================= ACTIONS ======================= */

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await personalDocumentsService.getAll(token);
      setDocs(data || []);
    } catch {
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchDocs();
  }, [fetchDocs]);

  const handleResetFilters = () => setFilters(INITIAL_FILTERS);

  const isFiltered = useMemo(() => 
    Object.values(filters).some(v => v !== ""), 
  [filters]);

  /* ======================= FILTRAGE OPTIMISÉ ======================= */

  const filteredDocs = useMemo(() => {
    return docs.filter((doc) => {
      const matchesSearch = !filters.search || doc.originalName?.toLowerCase().includes(filters.search.toLowerCase());
      const matchesCat = !filters.category || doc.category === filters.category;
      
      let matchesDate = true;
      const docDate = new Date(doc.createdAt);
      if (filters.startDate) matchesDate = matchesDate && docDate >= new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        matchesDate = matchesDate && docDate <= end;
      }
      return matchesSearch && matchesCat && matchesDate;
    });
  }, [docs, filters]);

  /* ======================= LOGIQUE DE SÉLECTION ======================= */

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredDocs.length && filteredDocs.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredDocs.map(d => d.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  /* ======================= GESTION FICHIERS ======================= */

  const handleOpenPreview = async (doc: DocumentItem) => {
    setPreview(prev => ({ ...prev, doc, loading: true, zoom: 1, editMode: false }));
    setEditForm({ originalName: doc.originalName, category: doc.category || "", description: doc.description || "" });
    
    try {
      const blob = await personalDocumentsService.getFileBlob(doc.id, token);
      const url = window.URL.createObjectURL(blob);
      setPreview(prev => {
        if (prev.url) window.URL.revokeObjectURL(prev.url);
        return { ...prev, url, loading: false };
      });
    } catch {
      toast.error("Échec de l'aperçu");
      setPreview(prev => ({ ...prev, doc: null, loading: false }));
    }
  };

  const closePreview = () => {
    if (preview.url) window.URL.revokeObjectURL(preview.url);
    setPreview({ doc: null, url: null, loading: false, zoom: 1, editMode: false });
  };

  const confirmDelete = async () => {
    try {
      if (deleteModal.bulk) {
        await Promise.all(Array.from(selectedIds).map(id => personalDocumentsService.remove(id, token)));
        setSelectedIds(new Set());
      } else if (deleteModal.id) {
        await personalDocumentsService.remove(deleteModal.id, token);
      }
      toast.success("Supprimé");
      fetchDocs();
    } catch {
      toast.error("Erreur lors de la suppression");
    } finally {
      setDeleteModal({ open: false, id: null, bulk: false });
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${["B", "KB", "MB", "GB"][i]}`;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-screen bg-white">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-3 text-slate-800">
          <Lock className="text-blue-600 w-8 h-8" /> Espace privé
        </h1>
        <Button onClick={() => setUploadModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 shadow-md">
          <FilePlus className="w-4 h-4 mr-2" /> Nouveau document
        </Button>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Rechercher un document..." 
              className="pl-10 bg-white" 
              value={filters.search} 
              onChange={(e) => setFilters({...filters, search: e.target.value})} 
            />
          </div>
          <select 
            className="h-10 border rounded-md px-3 bg-white text-sm focus:ring-2 ring-blue-500" 
            value={filters.category} 
            onChange={(e) => setFilters({...filters, category: e.target.value})}
          >
            <option value="">Toutes catégories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <Input type="date" className="bg-white" value={filters.startDate} onChange={(e) => setFilters({...filters, startDate: e.target.value})} />
          <div className="flex gap-2">
            <Input type="date" className="bg-white" value={filters.endDate} onChange={(e) => setFilters({...filters, endDate: e.target.value})} />
            {isFiltered && (
              <Button variant="outline" size="icon" onClick={handleResetFilters} title="Réinitialiser">
                <RotateCcw className="w-4 h-4 text-slate-500" />
              </Button>
            )}
          </div>
        </div>
        
        {/* MULTI-SELECTION BAR */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 bg-blue-600 text-white p-2 px-4 rounded-lg animate-in fade-in zoom-in duration-200">
            <span className="text-sm font-bold">{selectedIds.size} sélectionné(s)</span>
            <div className="flex-1" />
            <Button size="sm" variant="secondary" onClick={() => setDeleteModal({ open: true, id: null, bulk: true })}>
              <Trash2 className="w-3.5 h-3.5 mr-2" /> Supprimer la sélection
            </Button>
            <Button size="sm" variant="ghost" className="text-white hover:bg-blue-700" onClick={() => setSelectedIds(new Set())}>
              Annuler
            </Button>
          </div>
        )}
      </div>

      {/* DATA TABLE */}
      <div className="flex-1 border rounded-xl bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-sm border-b">
              <tr>
                <th className="p-4 w-12 border-b">
                  <Checkbox 
                    checked={filteredDocs.length > 0 && selectedIds.size === filteredDocs.length} 
                    onCheckedChange={toggleSelectAll} 
                  />
                </th>
                <th className="p-4 text-left font-semibold text-slate-600 border-b">Nom</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Catégorie</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Date</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Taille</th>
                <th className="p-4 text-right border-b">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-20 text-center"><Loader2 className="animate-spin mx-auto text-blue-600 w-8 h-8" /></td></tr>
              ) : filteredDocs.length === 0 ? (
                <tr><td colSpan={6} className="py-20 text-center text-slate-400">Aucun document trouvé</td></tr>
              ) : filteredDocs.map((doc) => (
                <tr key={doc.id} className={`group hover:bg-blue-50/50 transition-colors ${selectedIds.has(doc.id) ? 'bg-blue-50/30' : ''}`}>
                  <td className="p-4 text-center">
                    <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => toggleSelectOne(doc.id)} />
                  </td>
                  <td className="p-4 cursor-pointer font-medium text-slate-700" onClick={() => handleOpenPreview(doc)}>
                    <div className="flex items-center gap-3">
                      <img src={getFileIcon(doc.originalName)} className="w-8 h-8 object-contain" alt="" />
                      <span className="truncate max-w-xs">{doc.originalName}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant="outline" className="bg-white">{doc.category}</Badge>
                  </td>
                  <td className="p-4 text-center text-slate-500 whitespace-nowrap">
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-center text-slate-400 font-mono text-xs">{formatSize(doc.size)}</td>
                  <td className="p-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => handleOpenPreview(doc)}><Eye className="w-4 h-4 mr-2" /> Aperçu</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => personalDocumentsService.download(doc.id, token, doc.originalName)}><Download className="w-4 h-4 mr-2" /> Télécharger</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600" onClick={() => setDeleteModal({ open: true, id: doc.id, bulk: false })}>
                          <Trash2 className="w-4 h-4 mr-2" /> Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FULLSCREEN PREVIEW MODAL */}
      {preview.doc && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-200">
          <div className="bg-white w-full h-full flex flex-col">
            <div className="flex justify-between items-center p-3 border-b bg-white shadow-sm z-10">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={closePreview} className="rounded-full"><X className="w-5 h-5" /></Button>
                <div className="flex items-center gap-3 border-l pl-4">
                  <img src={getFileIcon(preview.doc.originalName)} className="w-6 h-6" alt="" />
                  <h3 className="font-bold text-slate-800 truncate max-w-[200px] sm:max-w-md">{preview.doc.originalName}</h3>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Imprimer</Button>
                <Button size="sm" className="bg-blue-600" onClick={() => setPreview(p => ({ ...p, editMode: !p.editMode }))}>
                  {preview.editMode ? "Fermer l'édition" : "Modifier"}
                </Button>
              </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* VIEWER */}
              <div className="flex-1 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                {preview.loading ? (
                  <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                ) : (
                  <div className="w-full h-full overflow-auto flex items-center justify-center p-4">
                    <div className="transition-transform duration-200 origin-center" style={{ transform: `scale(${preview.zoom})` }}>
                      {preview.url && (
                        (() => {
                          const ext = preview.doc?.originalName.split('.').pop()?.toLowerCase();
                          if (['jpg', 'jpeg', 'png', 'webp'].includes(ext!)) return <img src={preview.url} className="max-w-full max-h-[85vh] shadow-2xl rounded" alt="" />;
                          if (ext === 'pdf') return <iframe src={`${preview.url}#toolbar=0`} className="w-[80vw] h-[85vh] border-none bg-white rounded shadow-2xl" />;
                          return <div className="p-20 bg-white rounded-xl shadow-xl text-center">Aucun aperçu disponible</div>;
                        })()
                      )}
                    </div>
                  </div>
                )}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center bg-white shadow-2xl rounded-full p-1 border">
                  <Button variant="ghost" size="icon" onClick={() => setPreview(p => ({...p, zoom: Math.max(p.zoom - 0.2, 0.5)}))}><ZoomOut className="w-4 h-4" /></Button>
                  <span className="text-[10px] font-bold w-10 text-center">{Math.round(preview.zoom * 100)}%</span>
                  <Button variant="ghost" size="icon" onClick={() => setPreview(p => ({...p, zoom: Math.min(p.zoom + 0.2, 3)}))}><ZoomIn className="w-4 h-4" /></Button>
                </div>
              </div>

              {/* SIDEBAR DÉTAILS */}
              <div className={`w-80 border-l bg-slate-50 flex-col transition-all ${preview.editMode || true ? 'flex' : 'hidden lg:flex'}`}>
                <div className="p-6 space-y-6 overflow-y-auto">
                  <section>
                    <div className="flex items-center gap-2 mb-4 text-slate-800"><Info className="w-4 h-4" /><h4 className="font-bold text-xs uppercase tracking-wider">Propriétés</h4></div>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Nom</label>
                        {preview.editMode ? <Input value={editForm.originalName} onChange={(e) => setEditForm({...editForm, originalName: e.target.value})} /> : <p className="text-sm font-semibold">{preview.doc.originalName}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Catégorie</label>
                        {preview.editMode ? (
                          <select className="w-full h-9 border rounded-md px-2 text-sm bg-white" value={editForm.category} onChange={(e) => setEditForm({...editForm, category: e.target.value})}>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        ) : <div className="pt-1"><Badge variant="secondary">{preview.doc.category}</Badge></div>}
                      </div>
                      {preview.editMode && (
                        <Button className="w-full bg-green-600 hover:bg-green-700 h-9" onClick={async () => {
                          await personalDocumentsService.update(preview.doc!.id, editForm, token);
                          toast.success("Mis à jour");
                          fetchDocs();
                          setPreview(p => ({...p, editMode: false, doc: {...p.doc!, ...editForm}}));
                        }}><Save className="w-4 h-4 mr-2" /> Enregistrer</Button>
                      )}
                    </div>
                  </section>
                  <hr />
                  <section className="space-y-3">
                    <div className="flex justify-between text-xs text-slate-500"><span>Taille</span><span className="font-bold">{formatSize(preview.doc.size)}</span></div>
                    <div className="flex justify-between text-xs text-slate-500"><span>Créé le</span><span className="font-bold">{new Date(preview.doc.createdAt).toLocaleDateString()}</span></div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DIALOGS (UPLOAD & DELETE) */}
      <Dialog open={uploadModalOpen} onOpenChange={(open) => !uploadState.isUploading && setUploadModalOpen(open)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader><DialogTitle>Téléverser des documents</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className={`group p-8 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${uploadState.files.length ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-400'}`}>
              <input type="file" id="bulk-up" multiple className="hidden" disabled={uploadState.isUploading} onChange={(e) => e.target.files && setUploadState(s => ({...s, files: Array.from(e.target.files!)}))} />
              <label htmlFor="bulk-up" className="cursor-pointer flex flex-col items-center gap-3">
                <FilePlus className={`w-10 h-10 ${uploadState.files.length ? 'text-blue-600' : 'text-slate-300'}`} />
                <div>
                  <p className="text-sm font-bold text-slate-700">{uploadState.files.length ? `${uploadState.files.length} fichiers sélectionnés` : "Glissez vos fichiers ici"}</p>
                  <p className="text-xs text-slate-400 mt-1">PDF, JPG, PNG (Max 10MB)</p>
                </div>
              </label>
            </div>
            <select className="w-full h-11 border rounded-md px-3 text-sm bg-white focus:ring-2 ring-blue-500" value={uploadState.category} onChange={(e) => setUploadState(s => ({...s, category: e.target.value}))}>
              <option value="">Choisir une catégorie *</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {uploadState.isUploading && (
              <div className="space-y-2">
                <Progress value={uploadState.progress} className="h-2" />
                <p className="text-[10px] text-center text-slate-500 font-bold uppercase tracking-widest">Envoi en cours... {uploadState.progress}%</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)} disabled={uploadState.isUploading}>Annuler</Button>
            <Button onClick={async () => {
              if (!uploadState.files.length || !uploadState.category) return;
              setUploadState(s => ({...s, isUploading: true}));
              try {
                await personalDocumentsService.upload(uploadState.files, token, { category: uploadState.category, description: uploadState.description }, (ev) => {
                   if (ev.total) setUploadState(s => ({...s, progress: Math.round((ev.loaded * 100) / ev.total!)}));
                });
                toast.success("Documents ajoutés");
                fetchDocs();
                setUploadModalOpen(false);
                setUploadState({ files: [], category: "", description: "", isUploading: false, progress: 0 });
              } catch { toast.error("Erreur upload"); }
              finally { setUploadState(s => ({...s, isUploading: false})); }
            }} disabled={uploadState.isUploading || !uploadState.files.length || !uploadState.category} className="bg-blue-600">Démarrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteModal.open} onOpenChange={(o) => setDeleteModal(p => ({...p, open: o}))}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader><DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="w-5 h-5" /> Confirmation</DialogTitle></DialogHeader>
          <DialogDescription className="py-2">
            Êtes-vous sûr de vouloir supprimer {deleteModal.bulk ? `ces ${selectedIds.size} éléments` : "ce document"} ? Cette opération est définitive.
          </DialogDescription>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setDeleteModal({ open: false, id: null, bulk: false })}>Annuler</Button>
            <Button variant="destructive" onClick={confirmDelete} className="bg-red-600">Supprimer définitivement</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default PrivateSpace;