import React, { useState, useEffect, useMemo } from "react";
import {
  Lock,
  Search,
  MoreVertical,
  Download,
  Trash2,
  FilePlus,
  Filter,
  Loader2,
  X,
  CheckCircle2,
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
import { Label } from "@/components/ui/label";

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
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  // Upload States
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Filter States (COMPLETS)
  const [filterCategory, setFilterCategory] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterSize, setFilterSize] = useState<"" | "small" | "medium" | "large">("");

  const token = localStorage.getItem("token") || "";

  /* ======================= FILTRAGE COMPLET ======================= */
  const filteredDocs = useMemo(() => {
    return docs.filter((doc) => {
      const search = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || 
        doc.originalName?.toLowerCase().includes(search) ||
        doc.description?.toLowerCase().includes(search);

      const matchesCategory = !filterCategory || doc.category === filterCategory;

      const docTime = new Date(doc.createdAt).getTime();
      const from = filterDateFrom ? new Date(filterDateFrom).getTime() : null;
      const to = filterDateTo ? new Date(filterDateTo).getTime() : null;
      const matchesDate = (!from || docTime >= from) && (!to || docTime <= to);

      const matchesSize = !filterSize ||
        (filterSize === "small" && doc.size < 1_000_000) ||
        (filterSize === "medium" && doc.size >= 1_000_000 && doc.size < 10_000_000) ||
        (filterSize === "large" && doc.size >= 10_000_000);

      return matchesSearch && matchesCategory && matchesDate && matchesSize;
    });
  }, [docs, searchTerm, filterCategory, filterDateFrom, filterDateTo, filterSize]);

  const hasActiveFilters = searchTerm || filterCategory || filterDateFrom || filterDateTo || filterSize;

  const resetFilters = () => {
    setSearchTerm("");
    setFilterCategory("");
    setFilterDateFrom("");
    setFilterDateTo("");
    setFilterSize("");
    toast.info("Vue réinitialisée");
  };

  /* ======================= ACTIONS ======================= */
  const fetchDocs = async () => {
    try {
      setLoading(true);
      const data = await personalDocumentsService.getAll(token);
      setDocs(data || []);
    } catch { toast.error("Erreur de chargement"); } finally { setLoading(false); }
  };

  useEffect(() => { if (token) fetchDocs(); }, [token]);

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
    } catch { toast.error("Erreur de suppression groupée"); }
  };

  const handleBulkDownload = async () => {
    toast.info(`Préparation de ${selectedIds.length} téléchargements...`);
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

      {/* TOOLBAR FIXE */}
      <div className="space-y-4 mb-4 shrink-0 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Rechercher par nom ou description..."
              className="pl-10 bg-white border-slate-200 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button 
            variant="outline" 
            onClick={() => setFilterModalOpen(true)} 
            className={`relative bg-white ${hasActiveFilters ? "border-blue-500 text-blue-600 bg-blue-50" : ""}`}
          >
            <Filter className="w-4 h-4 mr-2" /> 
            Filtres
            {hasActiveFilters && <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-600 rounded-full border-2 border-white" />}
          </Button>
        </div>

        {/* STATUS BAR (Filtres & Sélection Multi) */}
        <div className="flex items-center justify-between min-h-[32px]">
          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-8 px-2">
                <X className="w-3.5 h-3.5 mr-1" /> Revenir à la normale
              </Button>
            )}
            {filterCategory && <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-100">Dossier: {filterCategory}</Badge>}
            {filterSize && <Badge variant="secondary" className="bg-slate-100 text-slate-700">Taille: {filterSize}</Badge>}
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 bg-white p-1 px-2 rounded-lg border border-blue-200 shadow-sm animate-in fade-in zoom-in-95">
              <span className="text-xs font-bold text-slate-600 px-2">{selectedIds.length} sélectionné(s)</span>
              <Button size="sm" variant="ghost" onClick={handleBulkDownload} className="h-7 text-blue-600"><Download className="w-3.5 h-3.5 mr-1" /> Télécharger</Button>
              <div className="w-[1px] h-4 bg-slate-200 mx-1" />
              <Button size="sm" variant="ghost" onClick={handleBulkDelete} className="h-7 text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5 mr-1" /> Supprimer</Button>
            </div>
          )}
        </div>
      </div>

      {/* TABLEAU AVEC SCROLL INTERNE */}
      <div className="flex-1 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-20 bg-slate-50 shadow-[0_1px_0_rgba(0,0,0,0.05)]">
              <tr>
                <th className="p-4 w-12 border-b">
                  <Checkbox 
                    checked={filteredDocs.length > 0 && selectedIds.length === filteredDocs.length}
                    onCheckedChange={toggleSelectAll}
                  />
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
                      <Checkbox 
                        checked={selectedIds.includes(doc.id)}
                        onCheckedChange={() => setSelectedIds(prev => prev.includes(doc.id) ? prev.filter(id => id !== doc.id) : [...prev, doc.id])}
                      />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="shrink-0"><img src={getFileIcon(doc.originalName)} className="w-9 h-9 object-contain" alt="icon" /></div>
                        <div className="flex flex-col min-w-0">
                            <span className="font-medium text-slate-700 truncate max-w-[250px] lg:max-w-[400px]">{doc.originalName}</span>
                            {doc.description && <span className="text-[11px] text-slate-400 truncate max-w-[250px]">{doc.description}</span>}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <Badge variant="outline" className="font-normal text-slate-600 bg-white">{doc.category || "Sans catégorie"}</Badge>
                    </td>
                    <td className="p-4 text-center text-slate-500 font-mono text-xs">{formatSize(doc.size)}</td>
                    <td className="p-4 text-right pr-6">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => personalDocumentsService.download(doc.id, token, doc.originalName)}>
                            <Download className="w-4 h-4 mr-2" /> Télécharger
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-600" onClick={() => { if(confirm("Supprimer ce document ?")) { personalDocumentsService.remove(doc.id, token); fetchDocs(); }}}>
                            <Trash2 className="w-4 h-4 mr-2" /> Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                    <td colSpan={5} className="py-40 text-center">
                        <div className="flex flex-col items-center text-slate-400 gap-2">
                            <Search className="w-10 h-10 opacity-20" />
                            <p className="text-lg font-medium">Aucun résultat</p>
                            <Button variant="link" onClick={resetFilters}>Effacer les filtres</Button>
                        </div>
                    </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* FOOTER FIXE DU TABLEAU */}
        <div className="px-6 py-3 bg-slate-50 border-t text-xs text-slate-500 flex justify-between items-center shrink-0">
          <div className="flex gap-4">
            <span>Total: <strong>{docs.length}</strong> documents</span>
            <span>Filtrés: <strong>{filteredDocs.length}</strong></span>
          </div>
          {selectedIds.length > 0 && (
            <span className="text-blue-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {selectedIds.length} éléments sélectionnés
            </span>
          )}
        </div>
      </div>

      {/* MODAL FILTRES (COMPLÈTE) */}
      <Dialog open={filterModalOpen} onOpenChange={setFilterModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>Filtrer ma bibliothèque</DialogTitle></DialogHeader>
          <div className="space-y-6 py-4">
            {/* Catégorie */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500">Catégorie</Label>
              <select 
                className="w-full h-10 border border-slate-200 rounded-md px-3 bg-white text-sm" 
                value={filterCategory} 
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">Toutes les catégories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Dates */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500">Période d'ajout</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <span className="text-[10px] text-slate-400">Du</span>
                    <Input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} className="h-9" />
                </div>
                <div className="space-y-1">
                    <span className="text-[10px] text-slate-400">Au</span>
                    <Input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} className="h-9" />
                </div>
              </div>
            </div>

            {/* Taille */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500">Taille du fichier</Label>
              <select 
                className="w-full h-10 border border-slate-200 rounded-md px-3 bg-white text-sm" 
                value={filterSize} 
                onChange={(e) => setFilterSize(e.target.value as any)}
              >
                <option value="">Toutes les tailles</option>
                <option value="small">Petit (&lt; 1 Mo)</option>
                <option value="medium">Moyen (1-10 Mo)</option>
                <option value="large">Gros (&gt; 10 Mo)</option>
              </select>
            </div>
          </div>
          <DialogFooter className="bg-slate-50 -m-6 mt-2 p-6 rounded-b-lg">
            <Button variant="ghost" onClick={resetFilters} className="text-slate-500">Tout réinitialiser</Button>
            <Button onClick={() => setFilterModalOpen(false)} className="bg-blue-600 hover:bg-blue-700">Appliquer les filtres</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* MODAL UPLOAD (Identique) */}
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
            <select className="w-full h-10 border border-slate-200 rounded-md px-3" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Sélectionner une catégorie...</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <Input placeholder="Description rapide..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)}>Annuler</Button>
            <Button onClick={handleUpload} disabled={isUploading || !selectedFiles.length} className="bg-blue-600 hover:bg-blue-700">
              {isUploading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null}
              {isUploading ? "Envoi en cours..." : "Uploader maintenant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrivateSpace;