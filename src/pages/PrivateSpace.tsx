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
  AlertCircle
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

  // --- ÉTATS PRÉVISUALISATION ---
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Upload States
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  
  // MODIFICATION ICI : Une seule date au lieu de From/To
  const [filterDate, setFilterDate] = useState(""); 
  
  const [filterSize, setFilterSize] = useState<"" | "small" | "medium" | "large">("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const token = localStorage.getItem("token") || "";

  /* ======================= LOGIQUE PRÉVISUALISATION ======================= */
  const handleOpenPreview = async (doc: DocumentItem) => {
    setPreviewDoc(doc);
    setIsPreviewLoading(true);
    try {
      const blob = await personalDocumentsService.getFileBlob(doc.id, token);
      const url = window.URL.createObjectURL(blob);
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
    } catch (err) {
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

  /* ======================= FILTRAGE ======================= */
  const filteredDocs = useMemo(() => {
    return docs.filter((doc) => {
      // Filtre texte
      const search = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || 
        doc.originalName?.toLowerCase().includes(search) ||
        doc.description?.toLowerCase().includes(search);
      
      // Filtre catégorie
      const matchesCategory = !filterCategory || doc.category === filterCategory;
      
      // MODIFICATION ICI : Filtre par date exacte (YYYY-MM-DD)
      // On convertit la date du document (ISO) en format YYYY-MM-DD pour comparer
      const docDateStr = new Date(doc.createdAt).toISOString().split('T')[0];
      const matchesDate = !filterDate || docDateStr === filterDate;

      // Filtre taille
      const matchesSize = !filterSize ||
        (filterSize === "small" && doc.size < 1_000_000) ||
        (filterSize === "medium" && doc.size >= 1_000_000 && doc.size < 10_000_000) ||
        (filterSize === "large" && doc.size >= 10_000_000);

      return matchesSearch && matchesCategory && matchesDate && matchesSize;
    });
  }, [docs, searchTerm, filterCategory, filterDate, filterSize]);

  const hasActiveFilters = searchTerm || filterCategory || filterDate || filterSize;

  const resetFilters = () => {
    setSearchTerm("");
    setFilterCategory("");
    setFilterDate(""); // Reset de la date unique
    setFilterSize("");
  };

  /* ======================= ACTIONS ======================= */
  const fetchDocs = async () => {
    try {
      setLoading(true);
      const data = await personalDocumentsService.getAll(token);
      setDocs(data || []);
    } catch { toast.error("Erreur de chargement"); } finally { setLoading(false); }
  };

  useEffect(() => { 
    if (token) fetchDocs(); 
    return () => { if (previewUrl) window.URL.revokeObjectURL(previewUrl); };
  }, [token]);

  const toggleSelectAll = () => {
    setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Supprimer ces ${selectedIds.length} documents ?`)) return;
    try {
      await Promise.all(selectedIds.map(id => personalDocumentsService.remove(id, token)));
      toast.success("Suppression réussie");
      setSelectedIds([]);
      fetchDocs();
    } catch { toast.error("Erreur de suppression"); }
  };

  const handleBulkDownload = async () => {
    const selectedItems = docs.filter(d => selectedIds.includes(d.id));
    for (const item of selectedItems) {
      await personalDocumentsService.download(item.id, token, item.originalName);
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${["B", "KB", "MB", "GB"][i]}`;
  };

  const handleUpload = async () => {
    if (!selectedFiles.length) return;
    try {
      setIsUploading(true);
      await personalDocumentsService.upload(selectedFiles, token, { category, description });
      toast.success("Upload réussi");
      setUploadModalOpen(false);
      setSelectedFiles([]);
      setCategory("");
      setDescription("");
      fetchDocs();
    } catch { toast.error("Erreur upload"); } finally { setIsUploading(false); }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-[calc(100vh-20px)] overflow-hidden">
      
      {/* HEADER FIXE */}
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-slate-800">
              <Lock className="text-blue-600 w-8 h-8" />
              Espace privé
            </h1>
            <p className="text-slate-500 text-sm mt-1">Gérez vos documents confidentiels en toute sécurité.</p>
        </div>
        <Button onClick={() => setUploadModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 h-11 px-6 shadow-lg shadow-blue-200">
          <FilePlus className="w-4 h-4 mr-2" /> Ajouter un document
        </Button>
      </div>

      {/* TOOLBAR */}
      <div className="space-y-3 mb-4 shrink-0 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* Recherche Texte */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Rechercher..."
              className="pl-10 bg-white border-slate-200"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* MODIFICATION ICI : Date Unique */}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
                type="date" 
                className="pl-10 bg-white border-slate-200" 
                value={filterDate} 
                onChange={(e) => setFilterDate(e.target.value)} 
                placeholder="Date d'ajout"
            />
          </div>

          {/* Filtre Taille */}
          <div className="relative">
            <HardDrive className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <select className="w-full h-10 border border-slate-200 rounded-md pl-10 bg-white text-sm outline-none" value={filterSize} onChange={(e) => setFilterSize(e.target.value as any)}>
                <option value="">Toutes les tailles</option>
                <option value="small">Petit (&lt; 1 Mo)</option>
                <option value="medium">Moyen (1-10 Mo)</option>
                <option value="large">Gros (&gt; 10 Mo)</option>
            </select>
          </div>

          {/* Filtre Catégorie */}
          <div className="relative">
            <select className="w-full h-10 rounded-md border border-slate-200 bg-white px-3 text-sm" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                <option value="">Toutes les catégories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

        </div>

        {/* Ligne du bas : Reset + Actions de masse */}
        <div className="flex items-center justify-between border-t border-slate-200/60 pt-3 gap-4">
            <div className="flex items-center gap-2 flex-1">
                {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-blue-600 hover:bg-blue-50">
                        <X className="w-4 h-4 mr-1" /> Effacer les filtres
                    </Button>
                )}
            </div>

            <div className="flex items-center gap-2">
                {selectedIds.length > 0 && (
                    <div className="flex items-center gap-2 bg-white p-1 px-3 rounded-lg border border-blue-200 shadow-sm">
                    <span className="text-xs font-bold text-slate-600 pr-2 border-r border-slate-200">{selectedIds.length} sélectionné(s)</span>
                    <Button size="sm" variant="ghost" onClick={handleBulkDownload} className="h-7 text-blue-600 hover:bg-blue-50"><Download className="w-3.5 h-3.5 mr-1" /> DL</Button>
                    <Button size="sm" variant="ghost" onClick={handleBulkDelete} className="h-7 text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5 mr-1" /> Suppr.</Button>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* TABLEAU */}
      <div className="flex-1 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-20 bg-slate-50 shadow-sm">
              <tr>
                <th className="p-4 w-12 border-b text-center">
                  <Checkbox checked={filteredDocs.length > 0 && selectedIds.length === filteredDocs.length} onCheckedChange={toggleSelectAll} />
                </th>
                <th className="p-4 text-left font-semibold text-slate-600 border-b">Nom du document</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Catégorie</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Taille</th>
                <th className="p-4 text-right border-b pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-blue-600 w-10 h-10" /></td></tr>
              ) : filteredDocs.length ? (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className={`group hover:bg-slate-50/80 transition-colors ${selectedIds.includes(doc.id) ? 'bg-blue-50/40' : ''}`}>
                    <td className="p-4 text-center">
                      <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => setSelectedIds(prev => prev.includes(doc.id) ? prev.filter(id => id !== doc.id) : [...prev, doc.id])} />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img src={getFileIcon(doc.originalName)} className="w-9 h-9 object-contain" alt="icon" />
                        <div className="flex flex-col min-w-0">
                            <span className="font-medium text-slate-700 truncate max-w-[250px] lg:max-w-[400px]">{doc.originalName}</span>
                            <div className="flex items-center gap-2">
                                {doc.description && <span className="text-[11px] text-slate-400 truncate max-w-[250px]">{doc.description}</span>}
                                {/* Affichage de la date en petit */}
                                <span className="text-[10px] text-slate-400 ml-auto bg-slate-100 px-1.5 rounded">{new Date(doc.createdAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <Badge variant="outline" className="font-normal text-slate-600 bg-white">{doc.category || "Sans catégorie"}</Badge>
                    </td>
                    <td className="p-4 text-center text-slate-500 font-mono text-xs">{formatSize(doc.size)}</td>
                    <td className="p-4 text-right pr-6">
                      <div className="flex justify-end items-center gap-1">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-500 hover:text-blue-600">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => handleOpenPreview(doc)} className="text-blue-600 focus:text-blue-700 focus:bg-blue-50">
                              <Eye className="w-4 h-4 mr-2" /> Aperçu
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => personalDocumentsService.download(doc.id, token, doc.originalName)}>
                              <Download className="w-4 h-4 mr-2" /> Télécharger
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-red-600 focus:bg-red-50 focus:text-red-600" 
                              onClick={() => { 
                                if(confirm("Supprimer ce document ?")) { 
                                  personalDocumentsService.remove(doc.id, token); 
                                  fetchDocs(); 
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="py-40 text-center text-slate-400 font-medium">Aucun résultat</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-3 bg-slate-50 border-t text-xs text-slate-500 flex justify-between items-center shrink-0">
          <span>Total: <strong>{docs.length}</strong> documents</span>
          {selectedIds.length > 0 && <span className="text-blue-600 font-medium">{selectedIds.length} sélectionnés</span>}
        </div>
      </div>

      {/* ================= MODAL PRÉVISUALISATION ================= */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50/80">
              <div className="flex items-center gap-3">
                <img src={getFileIcon(previewDoc.originalName)} className="w-7 h-7" alt="" />
                <div>
                  <h3 className="font-bold text-slate-800 leading-none mb-1">{previewDoc.originalName}</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">{previewDoc.category}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="h-9" onClick={() => personalDocumentsService.download(previewDoc.id, token, previewDoc.originalName)}>
                  <Download className="w-4 h-4 mr-2" /> Télécharger
                </Button>
                <Button variant="secondary" size="icon" className="rounded-full h-9 w-9" onClick={closePreview}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="flex-1 bg-slate-200 relative overflow-hidden">
              {isPreviewLoading ? (
                <div className="h-full flex flex-col items-center justify-center bg-white gap-3">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                  <p className="text-sm font-medium text-slate-400">Déchiffrement sécurisé...</p>
                </div>
              ) : previewUrl ? (
                (() => {
                  const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                  if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
                    return (
                      <div className="h-full flex items-center justify-center p-8">
                        <img src={previewUrl} className="max-w-full max-h-full object-contain shadow-2xl bg-white rounded-sm" alt="Aperçu" />
                      </div>
                    );
                  }
                  if (ext === 'pdf') {
                    return <iframe src={`${previewUrl}#toolbar=0`} className="w-full h-full border-none" />;
                  }
                  return (
                    <div className="h-full flex flex-col items-center justify-center bg-white p-8 text-center">
                      <div className="bg-amber-50 p-6 rounded-full mb-4">
                        <AlertCircle className="w-14 h-14 text-amber-500" />
                      </div>
                      <h4 className="text-xl font-bold text-slate-800">Aperçu indisponible</h4>
                      <p className="text-slate-500 max-w-sm mt-2 mb-8">
                        Le format <strong>.{ext}</strong> ne peut pas être visualisé directement. Veuillez télécharger le document pour le consulter.
                      </p>
                      <Button onClick={() => personalDocumentsService.download(previewDoc.id, token, previewDoc.originalName)} className="bg-blue-600 px-8">
                        Télécharger maintenant
                      </Button>
                    </div>
                  );
                })()
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* MODAL UPLOAD */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nouveau document</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center hover:border-blue-400 transition-colors">
                <input type="file" id="file-up" multiple className="hidden" onChange={(e) => e.target.files && setSelectedFiles(Array.from(e.target.files))} />
                <label htmlFor="file-up" className="cursor-pointer flex flex-col items-center gap-2">
                    <FilePlus className="w-8 h-8 text-blue-500" />
                    <span className="text-sm font-medium">{selectedFiles.length > 0 ? `${selectedFiles.length} fichiers sélectionnés` : "Cliquez pour choisir vos fichiers"}</span>
                </label>
            </div>
            <select className="w-full h-10 border border-slate-200 rounded-md px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Sélectionner une catégorie...</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <Input placeholder="Description rapide..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)}>Annuler</Button>
            <Button onClick={handleUpload} disabled={isUploading || !selectedFiles.length} className="bg-blue-600 hover:bg-blue-700">
              {isUploading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : "Uploader"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrivateSpace;