import React, { useState, useEffect, useMemo } from "react";
import {
  Lock,
  Search,
  MoreVertical,
  Download,
  Trash2,
  FilePlus,
  Loader2,
  X,
  Calendar,
  HardDrive,
  Eye,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  Maximize,
  Edit3,
  Share2,
  Printer,
  Info,
  Save,
  CheckCircle2,
  FileText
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

const PrivateSpace: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  // --- ÉTATS PRÉVISUALISATION & ÉDITION ---
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ originalName: "", category: "", description: "" });

  // --- ÉTATS SUPPRESSION ---
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<string | null>(null);
  const [isBulkDelete, setIsBulkDelete] = useState(false);

  // --- ÉTATS UPLOAD ---
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // --- ÉTATS FILTRES ---
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterDate, setFilterDate] = useState(""); 
  const [filterSize, setFilterSize] = useState<"" | "small" | "medium" | "large">("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const token = localStorage.getItem("token") || "";

  /* ======================= ACTIONS ======================= */
  
  const fetchDocs = async () => {
    try {
      setLoading(true);
      const data = await personalDocumentsService.getAll(token);
      setDocs(data || []);
    } catch { 
      toast.error("Erreur de chargement des documents"); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { 
    if (token) fetchDocs(); 
    return () => { if (previewUrl) window.URL.revokeObjectURL(previewUrl); };
  }, [token]);

  const handleUpload = async () => {
    if (!selectedFiles.length || !category) return;
    try {
      setIsUploading(true);
      setUploadProgress(0);

      const response = await personalDocumentsService.upload(
        selectedFiles,
        token,
        { category, description },
        (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        }
      );

      // Gestion des doublons renvoyés par le serveur
      if (response.duplicates && response.duplicates.length > 0) {
        toast.warning(`${response.duplicates.length} fichier(s) ignoré(s) car déjà existant(s).`);
      }

      toast.success("Opération terminée");
      setUploadModalOpen(false);
      setSelectedFiles([]);
      setCategory("");
      setDescription("");
      fetchDocs();
    } catch (err: any) {
      const msg = err.response?.data?.message || "Erreur lors de l'envoi";
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateDoc = async () => {
    if (!previewDoc) return;
    try {
      await personalDocumentsService.update(previewDoc.id, editForm, token);
      toast.success("Document mis à jour");
      setEditMode(false);
      setPreviewDoc({ ...previewDoc, ...editForm });
      fetchDocs();
    } catch {
      toast.error("Erreur de mise à jour");
    }
  };

  const confirmDelete = async () => {
    try {
      if (isBulkDelete) {
        await Promise.all(selectedIds.map(id => personalDocumentsService.remove(id, token)));
        setSelectedIds([]);
      } else if (docToDelete) {
        await personalDocumentsService.remove(docToDelete, token);
      }
      toast.success("Suppression effectuée");
      fetchDocs();
    } catch {
      toast.error("Erreur lors de la suppression");
    } finally {
      setDeleteModalOpen(false);
    }
  };

  /* ======================= PRÉVISUALISATION ======================= */
  
  const handleOpenPreview = async (doc: DocumentItem) => {
    setPreviewDoc(doc);
    setEditForm({ 
        originalName: doc.originalName, 
        category: doc.category || "", 
        description: doc.description || "" 
    });
    setIsPreviewLoading(true);
    setEditMode(false);
    setZoomLevel(1);
    try {
      const blob = await personalDocumentsService.getFileBlob(doc.id, token);
      const url = window.URL.createObjectURL(blob);
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
    } catch {
      toast.error("Impossible de charger l'aperçu");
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

  const handlePrint = () => {
    if (previewUrl) {
      const printWindow = window.open(previewUrl, '_blank');
      if (printWindow) printWindow.print();
    }
  };

  /* ======================= FORMATTAGE ======================= */
  
  const filteredDocs = useMemo(() => {
    return docs.filter((doc) => {
      const matchesSearch = !searchTerm || doc.originalName?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !filterCategory || doc.category === filterCategory;
      const matchesDate = !filterDate || new Date(doc.createdAt).toISOString().split('T')[0] === filterDate;
      const matchesSize = !filterSize || (
        filterSize === "small" ? doc.size < 1000000 : 
        filterSize === "medium" ? (doc.size >= 1000000 && doc.size < 10000000) : doc.size >= 10000000
      );
      return matchesSearch && matchesCategory && matchesDate && matchesSize;
    });
  }, [docs, searchTerm, filterCategory, filterDate, filterSize]);

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${["B", "KB", "MB", "GB"][i]}`;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-screen overflow-hidden">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-slate-800">
              <Lock className="text-blue-600 w-8 h-8" /> Espace privé
            </h1>
        </div>
        <Button onClick={() => setUploadModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 shadow-lg">
          <FilePlus className="w-4 h-4 mr-2" /> Ajouter
        </Button>
      </div>

      {/* TOOLBAR */}
      <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 mb-4 shrink-0 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative col-span-1 md:col-span-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input placeholder="Rechercher..." className="pl-10 bg-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <Input type="date" className="bg-white" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
          <select className="h-10 border rounded-md px-3 bg-white text-sm" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="">Toutes catégories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="h-10 border rounded-md px-3 bg-white text-sm" value={filterSize} onChange={(e) => setFilterSize(e.target.value as any)}>
              <option value="">Toutes tailles</option>
              <option value="small">Petit (&lt; 1 Mo)</option>
              <option value="medium">Moyen (1-10 Mo)</option>
              <option value="large">Gros (&gt; 10 Mo)</option>
          </select>
        </div>
        {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 bg-blue-50 p-2 rounded-lg border border-blue-100 animate-in slide-in-from-top-1">
                <span className="text-xs font-bold text-blue-700 ml-2">{selectedIds.length} sélectionné(s)</span>
                <Button size="sm" variant="destructive" onClick={() => {setIsBulkDelete(true); setDeleteModalOpen(true);}} className="h-7 px-3">
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Supprimer la sélection
                </Button>
            </div>
        )}
      </div>

      {/* TABLEAU */}
      <div className="flex-1 border rounded-xl bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-20 bg-slate-50 border-b">
              <tr>
                <th className="p-4 w-12 text-center border-b">
                  <Checkbox checked={filteredDocs.length > 0 && selectedIds.length === filteredDocs.length} 
                    onCheckedChange={() => setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id))} />
                </th>
                <th className="p-4 text-left font-semibold text-slate-600 border-b">Nom</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Catégorie</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Taille</th>
                <th className="p-4 text-right border-b">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="py-20 text-center"><Loader2 className="animate-spin mx-auto text-blue-600" /></td></tr>
              ) : filteredDocs.map((doc) => (
                <tr key={doc.id} className="group hover:bg-slate-50/80 transition-colors">
                  <td className="p-4 text-center">
                    <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => setSelectedIds(prev => prev.includes(doc.id) ? prev.filter(id => id !== doc.id) : [...prev, doc.id])} />
                  </td>
                  <td className="p-4 cursor-pointer" onClick={() => handleOpenPreview(doc)}>
                    <div className="flex items-center gap-3">
                      <img src={getFileIcon(doc.originalName)} className="w-8 h-8 object-contain" alt="" />
                      <span className="font-medium text-slate-700">{doc.originalName}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant="outline" className="font-normal">{doc.category}</Badge>
                  </td>
                  <td className="p-4 text-center text-slate-500">{formatSize(doc.size)}</td>
                  <td className="p-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleOpenPreview(doc)}><Eye className="w-4 h-4 mr-2" /> Aperçu</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => personalDocumentsService.download(doc.id, token, doc.originalName)}><Download className="w-4 h-4 mr-2" /> Télécharger</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600" onClick={() => { setDocToDelete(doc.id); setIsBulkDelete(false); setDeleteModalOpen(true); }}><Trash2 className="w-4 h-4 mr-2" /> Supprimer</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL PRÉVISUALISATION + OUTILS ================= */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300">
          <div className="bg-white w-full h-full flex flex-col overflow-hidden">
            
            {/* BARRE HAUTE */}
            <div className="flex justify-between items-center p-3 border-b bg-white shrink-0">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={closePreview} className="rounded-full"><X className="w-5 h-5" /></Button>
                <div className="flex items-center gap-3 border-l pl-4">
                  <img src={getFileIcon(previewDoc.originalName)} className="w-6 h-6" alt="" />
                  <h3 className="font-bold text-slate-800 truncate max-w-[300px]">{previewDoc.originalName}</h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="w-4 h-4 mr-2" /> Imprimer</Button>
                <Button variant="outline" size="sm" onClick={() => personalDocumentsService.download(previewDoc.id, token, previewDoc.originalName)}><Download className="w-4 h-4 mr-2" /> Télécharger</Button>
                <Button size="sm" className="bg-blue-600" onClick={() => setEditMode(!editMode)}>{editMode ? "Annuler" : "Modifier"}</Button>
              </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* ZONE APERÇU */}
              <div className="flex-1 bg-slate-100 relative overflow-auto flex items-center justify-center p-6">
                {isPreviewLoading ? (
                  <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                ) : (
                  <div className="transition-transform duration-200" style={{ transform: `scale(${zoomLevel})` }}>
                     {previewUrl && (
                        (() => {
                          const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                          if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
                            return <img src={previewUrl} className="max-w-full max-h-[80vh] shadow-2xl bg-white p-2" alt="" />;
                          }
                          if (ext === 'pdf') {
                            return <iframe src={`${previewUrl}#toolbar=0`} className="w-[70vw] h-[80vh] border-none bg-white shadow-lg" title="PDF" />;
                          }
                          return <div className="text-center p-10 bg-white rounded-lg shadow-lg">Aperçu non disponible pour ce format</div>;
                        })()
                     )}
                  </div>
                )}
                
                {/* CONTRÔLES ZOOM */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center bg-white shadow-xl rounded-full p-1 border">
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setZoomLevel(z => Math.max(z - 0.2, 0.5))}><ZoomOut className="w-4 h-4" /></Button>
                    <span className="text-xs font-bold w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setZoomLevel(z => Math.min(z + 0.2, 3))}><ZoomIn className="w-4 h-4" /></Button>
                </div>
              </div>

              {/* BARRE LATÉRALE D'OUTILS */}
              <div className="w-80 border-l bg-slate-50 overflow-y-auto hidden lg:block">
                <div className="p-6 space-y-8">
                  <div>
                    <div className="flex items-center gap-2 mb-4 text-slate-800"><Info className="w-4 h-4" /><h4 className="font-bold text-sm uppercase">Détails</h4></div>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Nom du fichier</label>
                        {editMode ? <Input value={editForm.originalName} onChange={(e) => setEditForm({...editForm, originalName: e.target.value})} /> : <p className="text-sm font-medium break-all">{previewDoc.originalName}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Catégorie</label>
                        {editMode ? (
                          <select className="w-full h-9 border rounded-md px-2 text-sm bg-white" value={editForm.category} onChange={(e) => setEditForm({...editForm, category: e.target.value})}>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        ) : <Badge variant="secondary">{previewDoc.category}</Badge>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Description</label>
                        {editMode ? <textarea className="w-full border rounded-md p-2 text-sm h-20" value={editForm.description} onChange={(e) => setEditForm({...editForm, description: e.target.value})} /> : <p className="text-sm text-slate-600 italic">{previewDoc.description || "Aucune note."}</p>}
                      </div>
                      {editMode && <Button className="w-full bg-green-600 hover:bg-green-700" onClick={handleUpdateDoc}><Save className="w-4 h-4 mr-2" /> Enregistrer</Button>}
                    </div>
                  </div>

                  <hr />

                  <div>
                    <div className="flex items-center gap-2 mb-4 text-slate-800"><HardDrive className="w-4 h-4" /><h4 className="font-bold text-sm uppercase">Infos techniques</h4></div>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="p-3 bg-white rounded border text-xs">
                        <span className="text-slate-400 block mb-1 uppercase text-[9px]">Poids du fichier</span>
                        <span className="font-bold">{formatSize(previewDoc.size)}</span>
                      </div>
                      <div className="p-3 bg-white rounded border text-xs">
                        <span className="text-slate-400 block mb-1 uppercase text-[9px]">Date de création</span>
                        <span className="font-bold">{new Date(previewDoc.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 space-y-2">
                     <Button variant="outline" className="w-full justify-start text-slate-600" onClick={() => { navigator.clipboard.writeText(previewDoc.originalName); toast.success("Copié !"); }}>
                       <Share2 className="w-4 h-4 mr-3" /> Partager le nom
                     </Button>
                     <Button variant="outline" className="w-full justify-start text-red-600 hover:bg-red-50 border-red-100" onClick={() => { closePreview(); setDocToDelete(previewDoc.id); setDeleteModalOpen(true); }}>
                       <Trash2 className="w-4 h-4 mr-3" /> Supprimer définitivement
                     </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UPLOAD */}
      <Dialog open={uploadModalOpen} onOpenChange={(open) => !isUploading && setUploadModalOpen(open)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nouveau document</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className={`p-8 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${selectedFiles.length ? 'border-blue-400 bg-blue-50' : 'border-slate-200'}`}>
                <input type="file" id="up" multiple className="hidden" disabled={isUploading} onChange={(e) => e.target.files && setSelectedFiles(Array.from(e.target.files))} />
                <label htmlFor="up" className="cursor-pointer flex flex-col items-center gap-2">
                    <FilePlus className="w-8 h-8 text-slate-400" />
                    <span className="text-sm font-medium">{selectedFiles.length ? `${selectedFiles.length} fichier(s) prêt(s)` : "Choisir des fichiers"}</span>
                </label>
            </div>
            <select className="w-full h-10 border rounded-md px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Sélectionner une catégorie *</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <Input placeholder="Description (optionnelle)" value={description} onChange={(e) => setDescription(e.target.value)} />
            {isUploading && <Progress value={uploadProgress} className="h-2" />}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)} disabled={isUploading}>Annuler</Button>
            <Button onClick={handleUpload} disabled={isUploading || !selectedFiles.length || !category} className="bg-blue-600">Lancer l'envoi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL SUPPRESSION */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader><DialogTitle className="text-red-600">Suppression</DialogTitle></DialogHeader>
          <DialogDescription>Êtes-vous sûr de vouloir supprimer définitivement ces éléments ? Cette action est irréversible.</DialogDescription>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteModalOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={confirmDelete}>Confirmer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default PrivateSpace;