import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search, MoreVertical, Download, Trash2, FilePlus,
  Loader2, X, Eye, Edit, Tag, RotateCcw, AlertCircle, FileText, Type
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
  
  const [preview, setPreview] = useState<{
    doc: DocumentItem | null;
    url: string | null;
    content: string | null;
    loading: boolean;
    editMode: boolean;
  }>({
    doc: null, url: null, content: null, loading: false, editMode: false
  });

  // État du formulaire d'édition
  const [editForm, setEditForm] = useState({ 
    name: "", 
    category: "", 
    tags: [] as string[] 
  });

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
      toast.error("Erreur de chargement");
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

  const handleOpenPreview = async (doc: DocumentItem, forceEditMode = false) => {
    const baseName = doc.originalName.replace(/\.[^/.]+$/, "");
    
    setPreview(prev => ({ 
        ...prev, 
        doc, 
        loading: true, 
        editMode: forceEditMode, 
        content: null 
    }));
    
    setEditForm({ 
      name: baseName, 
      category: doc.category || "", 
      tags: doc.tags || [] 
    });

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
      // 🔹 CORRECTION : Transformation du tableau tags[] en string pour TS et le Backend
      await personalDocumentsService.update(preview.doc.id, { 
        name: editForm.name, 
        category: editForm.category, 
        tags: editForm.tags.join(',') 
      }, token);
      
      toast.success("Document mis à jour avec succès");
      fetchDocs();
      setPreview(p => ({ ...p, editMode: false }));
    } catch (err: any) { 
        const msg = err.response?.data?.message;
        toast.error(Array.isArray(msg) ? msg[0] : (msg || "Erreur de mise à jour"));
    }
  };

  const handleDelete = async () => {
    const ids = deleteModal.bulk ? Array.from(selectedIds) : (deleteModal.id ? [deleteModal.id] : []);
    try {
      await Promise.all(ids.map(id => personalDocumentsService.remove(id, token)));
      toast.success("Supprimé");
      fetchDocs();
      setSelectedIds(new Set());
      setDeleteModal({ open: false, id: null, bulk: false });
    } catch { toast.error("Erreur"); }
  };

  const handleUpload = async () => {
    setUploadState(s => ({...s, isUploading: true}));
    try {
      const tags = uploadState.tagsInput.split(',').map(t => t.trim()).filter(t => t !== "");
      await personalDocumentsService.upload(uploadState.files, token, { category: uploadState.category, tags }, (ev) => {
        if (ev.total) setUploadState(s => ({...s, progress: Math.round((ev.loaded * 100) / ev.total!)}));
      });
      fetchDocs();
      setUploadModalOpen(false);
      setUploadState({ files: [], category: "", tagsInput: "", isUploading: false, progress: 0 });
    } catch { toast.error("Erreur d'import"); }
    finally { setUploadState(s => ({...s, isUploading: false})); }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-screen bg-white">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Espace privé</h1>
          <p className="text-slate-500 text-sm">Gestion sécurisée de vos documents</p>
        </div>
        <Button onClick={() => setUploadModalOpen(true)} className="bg-slate-900 hover:bg-black text-white px-6 rounded-xl shadow-lg transition-all">
          <FilePlus className="w-4 h-4 mr-2" /> Nouveau document
        </Button>
      </div>

      {/* TOOLBAR */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Rechercher..." 
              className="pl-9 bg-white border-slate-200 focus-visible:ring-slate-900" 
              value={filters.search} 
              onChange={(e) => setFilters({...filters, search: e.target.value})} 
            />
          </div>
          <div className="relative">
            <Tag className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Filtrer par tag..." 
              className="pl-9 bg-white border-slate-200 focus-visible:ring-slate-900" 
              value={filters.tag} 
              onChange={(e) => setFilters({...filters, tag: e.target.value})} 
            />
          </div>
          <select 
            className="h-10 rounded-md px-3 bg-white text-sm border border-slate-200 outline-none focus:ring-1 ring-slate-900" 
            value={filters.category} 
            onChange={(e) => setFilters({...filters, category: e.target.value})}
          >
            <option value="">Toutes catégories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <Input type="date" className="bg-white border-slate-200" value={filters.startDate} onChange={(e) => setFilters({...filters, startDate: e.target.value})} />
          <div className="flex gap-2">
            <Input type="date" className="bg-white border-slate-200 flex-1" value={filters.endDate} onChange={(e) => setFilters({...filters, endDate: e.target.value})} />
            <Button variant="outline" size="icon" onClick={() => setFilters(INITIAL_FILTERS)} title="Réinitialiser"><RotateCcw className="w-4 h-4" /></Button>
          </div>
        </div>
        
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 bg-slate-900 p-2 px-4 rounded-xl animate-in fade-in">
            <span className="text-sm font-medium text-white">{selectedIds.size} sélectionné(s)</span>
            <div className="flex-1" />
            <Button size="sm" variant="destructive" onClick={() => setDeleteModal({ open: true, id: null, bulk: true })} className="bg-red-500 hover:bg-red-600">
              Supprimer la sélection
            </Button>
            <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white" onClick={() => setSelectedIds(new Set())}>Annuler</Button>
          </div>
        )}
      </div>

      {/* TABLEAU */}
      <div className="flex-1 border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-sm">
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-4 w-12 text-center">
                  <Checkbox 
                    checked={filteredDocs.length > 0 && selectedIds.size === filteredDocs.length} 
                    onCheckedChange={(checked) => setSelectedIds(checked ? new Set(filteredDocs.map(d => d.id)) : new Set())} 
                  />
                </th>
                <th className="p-4 text-left font-semibold">Document</th>
                <th className="p-4 text-center font-semibold">Catégorie</th>
                <th className="p-4 text-center font-semibold">Date</th>
                <th className="p-4 text-right pr-6 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-slate-900 w-8 h-8" /></td></tr>
              ) : filteredDocs.map((doc) => (
                <tr key={doc.id} className="group hover:bg-slate-50 transition-colors">
                  <td className="p-4 text-center">
                    <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => {
                      const newSet = new Set(selectedIds);
                      newSet.has(doc.id) ? newSet.delete(doc.id) : newSet.add(doc.id);
                      setSelectedIds(newSet);
                    }} />
                  </td>
                  <td className="p-4 cursor-pointer" onClick={() => handleOpenPreview(doc)}>
                    <div className="flex items-center gap-3">
                      <img src={getFileIcon(doc.originalName)} className="w-6 h-6 object-contain" />
                      <span className="font-medium text-slate-900 truncate max-w-[250px]">{doc.originalName}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center"><Badge variant="outline" className="rounded-md font-normal text-slate-500">{doc.category}</Badge></td>
                  <td className="p-4 text-center text-slate-500">{new Date(doc.createdAt).toLocaleDateString()}</td>
                  <td className="p-4 text-right pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 shadow-xl">
                        <DropdownMenuItem onClick={() => handleOpenPreview(doc)}>
                            <Eye className="w-4 h-4 mr-2" /> Aperçu
                        </DropdownMenuItem>
                        
                        {/* 🔹 BOUTON MODIFIER AJOUTÉ ICI */}
                        <DropdownMenuItem onClick={() => handleOpenPreview(doc, true)}>
                            <Edit className="w-4 h-4 mr-2" /> Renommer / Modifier
                        </DropdownMenuItem>

                        <DropdownMenuItem onClick={() => personalDocumentsService.download(doc.id, token, doc.originalName)}>
                            <Download className="w-4 h-4 mr-2" /> Télécharger
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeleteModal({ open: true, id: doc.id, bulk: false })} className="text-red-600">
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

      {/* PREVIEW MODAL AVEC ÉDITION */}
      {preview.doc && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="flex justify-between items-center px-6 py-4 border-b bg-white">
              <div className="flex items-center gap-4">
                <img src={getFileIcon(preview.doc.originalName)} className="w-8 h-8 object-contain" />
                <div>
                  <h3 className="font-bold text-slate-900 truncate max-w-md">{preview.doc.originalName}</h3>
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{preview.doc.category}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant={preview.editMode ? "secondary" : "default"} size="sm" onClick={() => setPreview(p => ({...p, editMode: !p.editMode}))}>
                  {preview.editMode ? "Quitter l'édition" : "Détails / Modifier"}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setPreview({ doc: null, url: null, content: null, loading: false, editMode: false })}><X /></Button>
              </div>
            </div>
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 bg-slate-50 relative overflow-auto p-4 flex justify-center">
                {preview.loading ? <Loader2 className="w-10 h-10 animate-spin mt-20" /> : 
                 preview.content ? <div className="bg-white p-10 rounded shadow-sm w-full max-w-4xl" dangerouslySetInnerHTML={{ __html: preview.content }} /> :
                 preview.url ? <iframe src={preview.url} className="w-full h-full bg-white rounded border-none shadow-sm" /> : 
                 <div className="mt-20 text-slate-400 text-center"><AlertCircle className="mx-auto mb-2" /> Aperçu non disponible</div>}
              </div>
              
              {/* PANNEAU D'ÉDITION */}
              {preview.editMode && (
                <div className="w-80 border-l p-6 bg-white space-y-6 animate-in slide-in-from-right">
                  <h4 className="font-bold text-slate-900 border-b pb-2 flex items-center gap-2">
                    <Edit className="w-4 h-4 text-blue-600" /> Modification
                  </h4>
                  <div className="space-y-5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-2"><Type className="w-3 h-3" /> Nom</label>
                      <Input 
                        className="bg-slate-50 border-none mt-1 h-10 font-medium"
                        value={editForm.name} 
                        onChange={(e) => setEditForm({...editForm, name: e.target.value})} 
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400 uppercase">Catégorie</label>
                      <select className="w-full mt-1 h-10 border rounded px-2 text-sm bg-slate-50 outline-none focus:ring-1 ring-slate-900" value={editForm.category} onChange={(e) => setEditForm({...editForm, category: e.target.value})}>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-2"><Tag className="w-3 h-3" /> Tags</label>
                      <Input 
                        className="bg-slate-50 border-none mt-1 h-10"
                        value={editForm.tags.join(', ')} 
                        onChange={(e) => setEditForm({...editForm, tags: e.target.value.split(',').map(t => t.trim())})} 
                      />
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <Button className="w-full bg-slate-900 hover:bg-black text-white h-11" onClick={handleUpdateDoc}>
                      Enregistrer
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD DIALOG */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-slate-900 p-6 text-white text-center">
            <h2 className="text-xl font-bold">Nouveau document</h2>
            <p className="text-slate-400 text-xs mt-1">PDF, Images, Office acceptés</p>
          </div>
          <div className="p-6 space-y-4">
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer group">
              <input type="file" id="u" multiple className="hidden" onChange={(e) => e.target.files && setUploadState(s => ({...s, files: Array.from(e.target.files!)}))} />
              <label htmlFor="u" className="cursor-pointer">
                <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300 group-hover:text-slate-500 transition-colors" />
                <p className="text-sm font-semibold text-slate-600">{uploadState.files.length > 0 ? `${uploadState.files.length} fichiers` : "Choisir des fichiers"}</p>
              </label>
            </div>
            
            <div className="space-y-3">
              <select className="w-full h-11 border border-slate-200 rounded-xl px-3 text-sm" value={uploadState.category} onChange={(e) => setUploadState(s => ({...s, category: e.target.value}))}>
                  <option value="">Sélectionner une catégorie...</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <Input placeholder="Tags (optionnel)" className="h-11 rounded-xl" value={uploadState.tagsInput} onChange={(e) => setUploadState(s => ({...s, tagsInput: e.target.value}))} />
            </div>

            {uploadState.isUploading && <Progress value={uploadState.progress} className="h-1 bg-slate-100" />}
          </div>
          <div className="p-4 bg-slate-50 flex justify-end gap-2 px-6 border-t">
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)}>Annuler</Button>
            <Button className="bg-slate-900 text-white px-8 rounded-xl" disabled={!uploadState.files.length || !uploadState.category || uploadState.isUploading} onClick={handleUpload}>Importer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* DELETE DIALOG */}
      <Dialog open={deleteModal.open} onOpenChange={(o) => setDeleteModal(p => ({...p, open: o}))}>
        <DialogContent className="rounded-2xl max-w-xs p-6 text-center border-none shadow-2xl">
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3"><Trash2 className="w-6 h-6" /></div>
          <h3 className="font-bold text-slate-900 text-lg">Supprimer ?</h3>
          <div className="flex gap-2 mt-6">
            <Button variant="ghost" className="flex-1" onClick={() => setDeleteModal({ open: false, id: null, bulk: false })}>Annuler</Button>
            <Button variant="destructive" className="flex-1 bg-red-600" onClick={handleDelete}>Supprimer</Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default PrivateSpace;