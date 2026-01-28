import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Lock, Search, MoreVertical, Download, Trash2, FilePlus,
  Loader2, X, Eye, Edit, Tag, RotateCcw, AlertCircle, FileText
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
  tag: "",
  startDate: "",
  endDate: ""
};

const PrivateSpace: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  // Modales
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; id: string | null; bulk: boolean }>({
    open: false, id: null, bulk: false
  });
  const [renameModal, setRenameModal] = useState<{ open: boolean; id: string | null; name: string }>({
    open: false, id: null, name: ""
  });
  
  const [preview, setPreview] = useState<{
    doc: DocumentItem | null;
    url: string | null;
    content: string | null;
    loading: boolean;
    editMode: boolean;
  }>({
    doc: null, url: null, content: null, loading: false, editMode: false
  });

  const [editForm, setEditForm] = useState({ category: "", tags: [] as string[] });

  const [uploadState, setUploadState] = useState({
    files: [] as File[],
    category: "",
    tagsInput: "",
    isUploading: false,
    progress: 0
  });

  const token = localStorage.getItem("token") || "";

  /* ======================= LOGIQUE DATA ======================= */

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await personalDocumentsService.getAll(token, filters.tag);
      setDocs(data || []);
    } catch (err) {
      toast.error("Erreur de chargement des documents");
    } finally {
      setLoading(false);
    }
  }, [token, filters.tag]);

  useEffect(() => {
    if (token) fetchDocs();
  }, [fetchDocs]);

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

  /* ======================= ACTIONS ======================= */

  const handleOpenPreview = async (doc: DocumentItem) => {
    setPreview(prev => ({ ...prev, doc, loading: true, editMode: false, content: null }));
    setEditForm({ category: doc.category || "", tags: doc.tags || [] });
    
    try {
      const blob = await personalDocumentsService.getFileBlob(doc.id, token);
      const ext = doc.originalName.split('.').pop()?.toLowerCase();
      
      if (['doc', 'docx'].includes(ext || '')) {
        const { convertToHtml } = await import('mammoth');
        const arrayBuffer = await blob.arrayBuffer();
        const result = await convertToHtml({ arrayBuffer });
        setPreview(prev => ({ ...prev, content: result.value, loading: false }));
      } else if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
        const XLSX = await import('xlsx');
        const arrayBuffer = await blob.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        let htmlContent = '<div class="overflow-x-auto border rounded">';
        workbook.SheetNames.forEach((name) => {
          htmlContent += `<div class="p-4 border-b bg-slate-50 font-bold">${name}</div>`;
          htmlContent += XLSX.utils.sheet_to_html(workbook.Sheets[name]);
        });
        setPreview(prev => ({ ...prev, content: htmlContent + '</div>', loading: false }));
      } else {
        const url = window.URL.createObjectURL(blob);
        setPreview(prev => ({ ...prev, url, loading: false }));
      }
    } catch {
      toast.error("Impossible de charger l'aperçu");
      setPreview(prev => ({ ...prev, loading: false }));
    }
  };

  const handleUpdateDoc = async () => {
    if (!preview.doc) return;
    try {
      await personalDocumentsService.update(preview.doc.id, {
        category: editForm.category,
        tags: editForm.tags
      }, token);
      toast.success("Informations mises à jour");
      fetchDocs();
      setPreview(p => ({ ...p, editMode: false }));
    } catch {
      toast.error("Erreur de mise à jour");
    }
  };

  const handleDelete = async () => {
    const docId = deleteModal.id;
    const idsToDelete = deleteModal.bulk ? Array.from(selectedIds) : (docId ? [docId] : []);
    
    if (idsToDelete.length === 0) return;
    
    try {
      await Promise.all(idsToDelete.map(id => personalDocumentsService.remove(id, token)));
      toast.success(deleteModal.bulk ? "Documents supprimés" : "Document supprimé");
      fetchDocs();
      setSelectedIds(new Set());
      setDeleteModal({ open: false, id: null, bulk: false });
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleRename = async () => {
    if (!renameModal.id || !renameModal.name.trim()) return;
    try {
      await personalDocumentsService.update(renameModal.id, { name: renameModal.name.trim() }, token);
      toast.success("Fichier renommé");
      fetchDocs();
      setRenameModal({ open: false, id: null, name: "" });
    } catch {
      toast.error("Erreur lors du renommage");
    }
  };

  const handleUpload = async () => {
    setUploadState(s => ({...s, isUploading: true}));
    try {
      // Nettoyage des tags : enlève les espaces et limite à 20 car.
      const tags = uploadState.tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(t => t !== "")
        .map(t => t.substring(0, 20));

      await personalDocumentsService.upload(
        uploadState.files, 
        token, 
        { category: uploadState.category, tags }, 
        (ev) => {
          if (ev.total) setUploadState(s => ({...s, progress: Math.round((ev.loaded * 100) / ev.total!)}));
        }
      );
      toast.success("Documents importés");
      fetchDocs();
      setUploadModalOpen(false);
      setUploadState({ files: [], category: "", tagsInput: "", isUploading: false, progress: 0 });
    } catch {
      toast.error("Erreur lors de l'import");
    } finally {
      setUploadState(s => ({...s, isUploading: false}));
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${["B", "KB", "MB", "GB"][i]}`;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-screen bg-slate-50/30">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-3 text-slate-900">
            <div className="p-2 bg-blue-600 rounded-lg shadow-blue-200 shadow-lg">
              <Lock className="text-white w-6 h-6" />
            </div>
            Espace privé
          </h1>
          <p className="text-slate-500 mt-1 text-sm font-medium">Gérez vos documents personnels en toute sécurité</p>
        </div>
        <Button onClick={() => setUploadModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 shadow-md">
          <FilePlus className="w-4 h-4 mr-2" /> Nouveau document
        </Button>
      </div>

      {/* TOOLBAR FILTRES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Rechercher..." 
              className="pl-9 bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-blue-500" 
              value={filters.search} 
              onChange={(e) => setFilters({...filters, search: e.target.value})} 
            />
          </div>
          <div className="relative">
            <Tag className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Filtrer par tag..." 
              className="pl-9 bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-blue-500" 
              value={filters.tag} 
              onChange={(e) => setFilters({...filters, tag: e.target.value})} 
            />
          </div>
          <select 
            className="h-10 rounded-md px-3 bg-slate-50 text-sm border-none focus:ring-1 ring-blue-500 outline-none text-slate-600" 
            value={filters.category} 
            onChange={(e) => setFilters({...filters, category: e.target.value})}
          >
            <option value="">Toutes catégories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <Input type="date" className="bg-slate-50 border-none" value={filters.startDate} onChange={(e) => setFilters({...filters, startDate: e.target.value})} />
          <div className="flex gap-2">
            <Input type="date" className="bg-slate-50 border-none flex-1" value={filters.endDate} onChange={(e) => setFilters({...filters, endDate: e.target.value})} />
            <Button variant="ghost" size="icon" className="hover:bg-slate-100" onClick={() => setFilters(INITIAL_FILTERS)} title="Réinitialiser">
              <RotateCcw className="w-4 h-4 text-slate-500" />
            </Button>
          </div>
        </div>
        
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 p-2 px-4 rounded-xl animate-in slide-in-from-top-1">
            <span className="text-sm font-semibold text-blue-700">{selectedIds.size} sélectionné(s)</span>
            <div className="flex-1" />
            <Button size="sm" variant="destructive" onClick={() => setDeleteModal({ open: true, id: null, bulk: true })}>
              <Trash2 className="w-3.5 h-3.5 mr-2" /> Supprimer la sélection
            </Button>
            <Button size="sm" variant="ghost" className="text-slate-500" onClick={() => setSelectedIds(new Set())}>Annuler</Button>
          </div>
        )}
      </div>

      {/* TABLEAU */}
      <div className="flex-1 border border-slate-200 rounded-2xl bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-20 bg-slate-50/80 backdrop-blur-md border-b border-slate-200">
              <tr>
                <th className="p-4 w-12 text-center">
                  <Checkbox 
                    checked={filteredDocs.length > 0 && selectedIds.size === filteredDocs.length} 
                    onCheckedChange={(checked) => {
                      if (!checked) setSelectedIds(new Set());
                      else setSelectedIds(new Set(filteredDocs.map(d => d.id)));
                    }} 
                  />
                </th>
                <th className="p-4 text-left font-semibold text-slate-600">Document</th>
                <th className="p-4 text-center font-semibold text-slate-600">Catégorie</th>
                <th className="p-4 text-center font-semibold text-slate-600">Date d'ajout</th>
                <th className="p-4 text-center font-semibold text-slate-600">Taille</th>
                <th className="p-4 text-right pr-6 font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-blue-600 w-10 h-10" /></td></tr>
              ) : filteredDocs.length === 0 ? (
                <tr><td colSpan={6} className="py-24 text-center">
                  <div className="flex flex-col items-center text-slate-400">
                    <Search className="w-12 h-12 mb-3 opacity-20" />
                    <p className="font-medium">Aucun document ne correspond à votre recherche</p>
                  </div>
                </td></tr>
              ) : filteredDocs.map((doc) => (
                <tr key={doc.id} className={`group hover:bg-slate-50 transition-colors ${selectedIds.has(doc.id) ? 'bg-blue-50/40' : ''}`}>
                  <td className="p-4 text-center">
                    <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => {
                      const newSet = new Set(selectedIds);
                      if (newSet.has(doc.id)) newSet.delete(doc.id); else newSet.add(doc.id);
                      setSelectedIds(newSet);
                    }} />
                  </td>
                  <td className="p-4 cursor-pointer" onClick={() => handleOpenPreview(doc)}>
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center bg-slate-100 rounded-lg group-hover:bg-white transition-colors">
                        <img src={getFileIcon(doc.originalName)} className="w-6 h-6 object-contain" alt="" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-slate-700 truncate max-w-[300px]">{doc.originalName}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {doc.tags?.slice(0, 3).map((t, i) => (
                            <span key={i} className="text-[10px] bg-white text-slate-500 px-1.5 py-0.5 rounded border border-slate-200 truncate max-w-[80px]" title={t}>
                              #{t}
                            </span>
                          ))}
                          {(doc.tags?.length || 0) > 3 && <span className="text-[10px] text-blue-500 font-bold">+{doc.tags!.length - 3}</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium">{doc.category}</Badge>
                  </td>
                  <td className="p-4 text-center text-slate-500 font-medium">
                    {new Date(doc.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="p-4 text-center text-slate-400 font-mono text-xs uppercase">{formatSize(doc.size)}</td>
                  <td className="p-4 text-right pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="rounded-full hover:bg-slate-200"><MoreVertical className="w-4 h-4 text-slate-500" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52 p-1 shadow-xl border-slate-200">
                        <DropdownMenuItem className="rounded-md" onClick={() => handleOpenPreview(doc)}><Eye className="w-4 h-4 mr-2 text-blue-500" /> Aperçu rapide</DropdownMenuItem>
                        <DropdownMenuItem className="rounded-md" onClick={() => personalDocumentsService.download(doc.id, token, doc.originalName)}><Download className="w-4 h-4 mr-2 text-slate-500" /> Télécharger</DropdownMenuItem>
                        <DropdownMenuItem className="rounded-md" onClick={() => setRenameModal({ open: true, id: doc.id, name: doc.originalName.replace(/\.[^/.]+$/, "") })}><Edit className="w-4 h-4 mr-2 text-slate-500" /> Renommer</DropdownMenuItem>
                        <div className="h-px bg-slate-100 my-1" />
                        <DropdownMenuItem className="rounded-md text-red-600 focus:bg-red-50 focus:text-red-700" onClick={() => setDeleteModal({ open: true, id: doc.id, bulk: false })}><Trash2 className="w-4 h-4 mr-2" /> Supprimer</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PREVIEW MODAL */}
      {preview.doc && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-slate-100 rounded-xl"><img src={getFileIcon(preview.doc.originalName)} className="w-6 h-6" alt="" /></div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg leading-tight truncate max-w-md">{preview.doc.originalName}</h3>
                  <div className="flex gap-2 mt-1">
                    {preview.doc.tags?.slice(0, 5).map(t => <span key={t} className="text-[11px] font-bold text-blue-600">#{t}</span>)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant={preview.editMode ? "secondary" : "outline"} size="sm" onClick={() => setPreview(p => ({...p, editMode: !p.editMode}))}>
                  {preview.editMode ? "Fermer l'édition" : <><Edit className="w-4 h-4 mr-2" /> Modifier</>}
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100" onClick={() => { if (preview.url) window.URL.revokeObjectURL(preview.url); setPreview({ doc: null, url: null, content: null, loading: false, editMode: false }); }}><X className="w-5 h-5" /></Button>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 bg-slate-100 relative overflow-auto p-6 flex justify-center shadow-inner">
                {preview.loading ? (
                  <div className="flex flex-col items-center mt-32"><Loader2 className="w-12 h-12 animate-spin text-blue-600" /><p className="text-slate-500 mt-4 font-medium">Chargement du contenu...</p></div>
                ) : preview.content ? (
                  <div className="bg-white p-12 rounded-xl shadow-sm w-full max-w-4xl prose prose-slate mx-auto min-h-full" dangerouslySetInnerHTML={{ __html: preview.content }} />
                ) : preview.url ? (
                  preview.doc.originalName.match(/\.(pdf)$/i) 
                    ? <iframe src={preview.url} className="w-full h-full bg-white rounded-xl shadow-lg border-none" />
                    : <img src={preview.url} className="max-w-full h-auto rounded-lg shadow-2xl self-start" alt="" />
                ) : (
                  <div className="flex flex-col items-center mt-32 text-slate-400">
                    <AlertCircle className="w-16 h-16 opacity-20 mb-4" />
                    <p className="text-lg font-medium">Aucun aperçu disponible pour ce format</p>
                    <Button variant="link" className="mt-2 text-blue-600" onClick={() => personalDocumentsService.download(preview.doc!.id, token, preview.doc!.originalName)}>Télécharger le fichier</Button>
                  </div>
                )}
              </div>

              {preview.editMode && (
                <div className="w-80 border-l p-8 bg-white space-y-8 animate-in slide-in-from-right duration-300 overflow-y-auto">
                  <div>
                    <h4 className="font-bold text-slate-900 mb-6 flex items-center gap-2"><Edit className="w-4 h-4" /> Détails du document</h4>
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Catégorie principale</label>
                        <select className="w-full h-11 border rounded-xl px-3 bg-slate-50 text-sm focus:ring-2 ring-blue-500 outline-none" value={editForm.category} onChange={(e) => setEditForm({...editForm, category: e.target.value})}>
                          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Mots-clés (tags)</label>
                        <Input 
                          className="bg-slate-50 border-none h-11"
                          placeholder="Séparez par des virgules..."
                          value={editForm.tags.join(', ')} 
                          onChange={(e) => setEditForm({...editForm, tags: e.target.value.split(',').map(t => t.trim())})} 
                        />
                        <p className="text-[10px] text-slate-500 italic">Ex: contrat, urgent, 2024</p>
                      </div>
                    </div>
                  </div>
                  <div className="pt-6 border-t">
                    <Button className="w-full bg-blue-600 shadow-lg shadow-blue-200 py-6 text-md font-bold" onClick={handleUpdateDoc}>Enregistrer les modifications</Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD DIALOG */}
      <Dialog open={uploadModalOpen} onOpenChange={(open) => !uploadState.isUploading && setUploadModalOpen(open)}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden rounded-3xl border-none shadow-2xl">
          <div className="bg-blue-600 p-8 text-white">
            <h2 className="text-2xl font-bold flex items-center gap-2"><FilePlus className="w-6 h-6" /> Importer</h2>
            <p className="text-blue-100 mt-1 opacity-80">Ajoutez des documents à votre espace sécurisé</p>
          </div>
          <div className="p-8 space-y-5 grid grid-cols-2 gap-8">
            <div className="group relative border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer">
              <input type="file" id="up" multiple className="hidden" onChange={(e) => e.target.files && setUploadState(s => ({...s, files: Array.from(e.target.files!)}))} />
              <label htmlFor="up" className="cursor-pointer">
                <div className="bg-slate-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-100 transition-colors">
                  <FileText className="w-8 h-8 text-slate-400 group-hover:text-blue-600" />
                </div>
                <p className="text-sm font-bold text-slate-700">{uploadState.files.length > 0 ? `${uploadState.files.length} fichiers sélectionnés` : "Glissez-déposez vos fichiers ici"}</p>
                <p className="text-xs text-slate-400 mt-1">PDF, Images, Word, Excel (Max 10MB)</p>
              </label>
            </div>
            
            <div className="space-y-3 col-span-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Catégorie</label>
                <select className="w-full h-10 border rounded-lg px-3 text-sm bg-white outline-none focus:ring-2 ring-blue-500" value={uploadState.category} onChange={(e) => setUploadState(s => ({...s, category: e.target.value}))}>
                  <option value="">Choisir une catégorie...</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Tags (optionnel)</label>
                <Input placeholder="Ex: urgent, 2024, banque" className="h-10 rounded-lg" />
              </div>
            </div>

            {uploadState.isUploading && (
              <div className="space-y-2 pt-2 animate-in fade-in col-span-2">
                <div className="flex justify-between text-xs font-bold text-blue-600 uppercase"><span>Envoi en cours...</span><span>{uploadState.progress}%</span></div>
                <Progress value={uploadState.progress} className="h-2 bg-slate-100 shadow-inner" />
              </div>
            )}
          </div>
          <div className="p-6 bg-slate-50 flex justify-end gap-3 border-t">
            <Button variant="ghost" className="rounded-lg px-6" onClick={() => setUploadModalOpen(false)} disabled={uploadState.isUploading}>Annuler</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 px-8 rounded-lg shadow-lg shadow-blue-100" disabled={!uploadState.files.length || !uploadState.category || uploadState.isUploading} onClick={handleUpload}>Démarrer l'import</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* RENAME DIALOG */}
      <Dialog open={renameModal.open} onOpenChange={(o) => setRenameModal(p => ({...p, open: o}))}>
        <DialogContent className="rounded-3xl p-8">
          <DialogHeader><DialogTitle className="text-xl">Renommer le fichier</DialogTitle></DialogHeader>
          <div className="py-4">
            <Input className="h-12 bg-slate-50 rounded-2xl border-none text-lg font-medium" value={renameModal.name} onChange={(e) => setRenameModal(p => ({...p, name: e.target.value}))} />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => setRenameModal({ open: false, id: null, name: "" })}>Annuler</Button>
            <Button className="bg-blue-600 rounded-xl px-8" onClick={handleRename}>Confirmer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE DIALOG */}
      <Dialog open={deleteModal.open} onOpenChange={(o) => setDeleteModal(p => ({...p, open: o}))}>
        <DialogContent className="rounded-3xl p-8 max-w-sm text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600"><Trash2 className="w-8 h-8" /></div>
          <DialogHeader><DialogTitle className="text-xl text-center">Supprimer l'élément ?</DialogTitle></DialogHeader>
          <p className="text-slate-500 my-4 leading-relaxed">Cette action déplacera le fichier vers la corbeille. Vous pourrez le restaurer ultérieurement.</p>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Button variant="ghost" className="rounded-xl" onClick={() => setDeleteModal({ open: false, id: null, bulk: false })}>Conserver</Button>
            <Button variant="destructive" className="rounded-xl bg-red-600 shadow-lg shadow-red-100" onClick={handleDelete}>Supprimer</Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default PrivateSpace;