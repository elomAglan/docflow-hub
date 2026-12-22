import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, MoreVertical, Trash2, Loader2, X, 
  RotateCcw, History, Calendar, ArrowLeft, 
  AlertCircle, ShieldAlert, Tag, Type
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import { documentService, Document } from "@/services/document.service";
import { authService } from "@/services/authService";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* --- Helpers --- */
const formatFileSize = (bytes?: number) => {
  if (!bytes) return "0 B";
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + " " + ["B", "KB", "MB", "GB"][i];
};

const getFileIcon = (filename: string) => {
  const ext = filename?.split('.').pop()?.toLowerCase() || '';
  const icons: Record<string, string> = {
    pdf: '/png/pdf.png',
    jpg: '/png/image.png', jpeg: '/png/image.png', png: '/png/image.png',
    doc: '/png/word.png', docx: '/png/word.png',
    xls: '/png/excel.png', xlsx: '/png/excel.png', csv: '/png/excel.png'
  };
  return icons[ext] || '/png/file.png';
};

export default function Archives() {
  const navigate = useNavigate();
  const isAdmin = authService.isAdmin();

  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Correction : Ajout de startDate et endDate pour le tri
  const [filters, setFilters] = useState({ 
    search: "", 
    startDate: "", 
    endDate: "" 
  });

  const [deleteModal, setDeleteModal] = useState<{ open: boolean; id: string | null; bulk: boolean }>({
    open: false, id: null, bulk: false
  });

  const [preview, setPreview] = useState<{
    doc: Document | null;
    loading: boolean;
  }>({ doc: null, loading: false });

  /* ======================= DATA ======================= */

  const loadArchives = useCallback(async () => {
    try {
      setLoading(true);
      const data = await documentService.findArchived();
      setDocuments(data || []);
      setSelectedIds(new Set());
    } catch {
      toast.error("Erreur de chargement des archives");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadArchives(); }, [loadArchives]);

  // Logique de filtrage par texte et par plage de dates
  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch = !filters.search || 
        doc.originalName?.toLowerCase().includes(filters.search.toLowerCase());
      
      const docDate = doc.updatedAt?.split("T")[0] || "";
      const matchesStart = !filters.startDate || docDate >= filters.startDate;
      const matchesEnd = !filters.endDate || docDate <= filters.endDate;

      return matchesSearch && matchesStart && matchesEnd;
    });
  }, [documents, filters]);

  /* ======================= ACTIONS ======================= */

  const handleRestore = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => documentService.restoreArchive(id)));
      toast.success("Documents restaurés avec succès");
      loadArchives();
    } catch { toast.error("Erreur lors de la restauration"); }
  };

  const handleDelete = async () => {
    const ids = deleteModal.bulk ? Array.from(selectedIds) : (deleteModal.id ? [deleteModal.id] : []);
    try {
      await Promise.all(ids.map(id => documentService.permanentDelete(id)));
      toast.success("Supprimé définitivement");
      loadArchives();
      setSelectedIds(new Set());
      setDeleteModal({ open: false, id: null, bulk: false });
    } catch { toast.error("Erreur de suppression"); }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-screen bg-white">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate("/documents")} 
            className="p-0 h-auto hover:bg-transparent text-slate-500 mb-2"
          >
          </Button>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            Archives <History className="w-6 h-6 text-slate-400" />
          </h1>
          <p className="text-slate-500 text-sm">Espace de stockage sécurisé pour vos documents archivés</p>
        </div>
      </div>

      {/* TOOLBAR AVEC FILTRE DE DATE */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          
          {/* Recherche */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Rechercher un fichier..." 
              className="pl-9 bg-white" 
              value={filters.search} 
              onChange={(e) => setFilters({...filters, search: e.target.value})} 
            />
          </div>

          {/* Date Début */}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
            <Input 
              type="date" 
              className="pl-9 bg-white" 
              value={filters.startDate} 
              onChange={(e) => setFilters({...filters, startDate: e.target.value})} 
            />
          </div>

          {/* Date Fin */}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
            <Input 
              type="date" 
              className="pl-9 bg-white" 
              value={filters.endDate} 
              onChange={(e) => setFilters({...filters, endDate: e.target.value})} 
            />
          </div>

          {/* Réinitialiser */}
          <Button 
            variant="outline" 
            className="rounded-lg border-slate-200" 
            onClick={() => setFilters({ search: "", startDate: "", endDate: "" })}
          >
            <RotateCcw className="w-4 h-4 mr-2" /> Réinitialiser
          </Button>
        </div>
        
        {/* Actions Groupées */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 bg-slate-900 p-3 rounded-lg animate-in slide-in-from-top-2">
            <span className="text-sm font-medium text-white">{selectedIds.size} document(s) sélectionné(s)</span>
            <div className="flex-1" />
            <Button size="sm" variant="secondary" onClick={() => handleRestore(Array.from(selectedIds))}>
              Restaurer
            </Button>
            {isAdmin && (
              <Button size="sm" variant="destructive" onClick={() => setDeleteModal({ open: true, id: null, bulk: true })}>
                Supprimer définitivement
              </Button>
            )}
            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setSelectedIds(new Set())}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* TABLEAU */}
      <div className="flex-1 border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-sm">
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-4 w-12 text-center">
                  <Checkbox 
                    checked={filteredDocs.length > 0 && selectedIds.size === filteredDocs.length} 
                    onCheckedChange={(checked) => setSelectedIds(checked ? new Set(filteredDocs.map(d => d.id)) : new Set())} 
                  />
                </th>
                <th className="p-4 text-left font-semibold">Nom du fichier</th>
                <th className="p-4 text-center font-semibold hidden md:table-cell">Détails</th>
                <th className="p-4 text-center font-semibold">Date d'archive</th>
                <th className="p-4 text-right pr-6 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-slate-400 w-8 h-8" /></td></tr>
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-32 text-center">
                    <History className="w-12 h-12 mx-auto text-slate-200 mb-4" />
                    <p className="text-slate-400">Aucun document trouvé dans les archives</p>
                  </td>
                </tr>
              ) : filteredDocs.map((doc) => (
                <tr key={doc.id} className={cn("group hover:bg-slate-50 transition-colors", selectedIds.has(doc.id) && "bg-blue-50/50")}>
                  <td className="p-4 text-center">
                    <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => {
                      const newSet = new Set(selectedIds);
                      if (newSet.has(doc.id)) newSet.delete(doc.id);
                      else newSet.add(doc.id);
                      setSelectedIds(newSet);
                    }} />
                  </td>
                  <td className="p-4 cursor-pointer" onClick={() => setPreview({ doc, loading: false })}>
                    <div className="flex items-center gap-3">
                      <img src={getFileIcon(doc.originalName)} alt="icon" className="w-8 h-8 object-contain" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-slate-900 truncate max-w-[300px]">{doc.originalName}</span>
                        <span className="text-[10px] text-slate-400">ID: {doc.id.slice(0, 8)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center hidden md:table-cell">
                    <div className="flex flex-col gap-1 items-center">
                      <Badge variant="outline" className="text-[10px] font-normal">
                        {doc.category?.name || "Sans catégorie"}
                      </Badge>
                      <span className="text-[10px] text-slate-500">{formatFileSize(doc.size)}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className="text-slate-600">
                      {new Date(doc.updatedAt || "").toLocaleDateString()}
                    </span>
                  </td>
                  <td className="p-4 text-right pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost"><MoreVertical className="w-4 h-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => handleRestore([doc.id])}>
                          <RotateCcw className="w-4 h-4 mr-2 text-slate-400" /> Restaurer
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPreview({ doc, loading: false })}>
                          <AlertCircle className="w-4 h-4 mr-2 text-slate-400" /> Informations
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => setDeleteModal({ open: true, id: doc.id, bulk: false })} 
                              className="text-red-600 focus:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Supprimer définitivement
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL INFOS */}
      {preview.doc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="bg-slate-900 p-6 text-white text-center relative">
                <Button variant="ghost" size="icon" className="absolute top-2 right-2 text-white/50 hover:text-white" onClick={() => setPreview({ doc: null, loading: false })}><X /></Button>
                <div className="w-16 h-16 bg-white/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <img src={getFileIcon(preview.doc.originalName)} className="w-8 h-8" alt="doc" />
                </div>
                <h3 className="font-bold text-lg truncate px-4">{preview.doc.originalName}</h3>
            </div>
            
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1 mb-1"><Tag className="w-3 h-3" /> Catégorie</label>
                        <p className="text-sm font-medium">{preview.doc.category?.name || "Non défini"}</p>
                    </div>
                    <div>
                        <label className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1 mb-1"><Type className="w-3 h-3" /> Taille</label>
                        <p className="text-sm font-medium">{formatFileSize(preview.doc.size)}</p>
                    </div>
                    <div className="col-span-2 pt-2 border-t">
                        <label className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1 mb-1"><Calendar className="w-3 h-3" /> Date d'archivage</label>
                        <p className="text-sm font-medium">{new Date(preview.doc.updatedAt || "").toLocaleString()}</p>
                    </div>
                </div>
                <Button className="w-full mt-4" onClick={() => { handleRestore([preview.doc!.id]); setPreview({ doc: null, loading: false }); }}>
                    Restaurer ce document
                </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SUPPRESSION */}
      <Dialog open={deleteModal.open} onOpenChange={(o) => setDeleteModal(p => ({...p, open: o}))}>
        <DialogContent className="max-w-sm p-0 overflow-hidden border-none shadow-xl rounded-xl">
          <div className="bg-red-50 p-6 text-center">
            <ShieldAlert className="w-12 h-12 text-red-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-red-900">Confirmation de suppression</h3>
            <p className="text-red-700 text-sm mt-1">Cette action est définitive. Le fichier sera effacé du serveur.</p>
          </div>
          <div className="p-4 bg-white flex flex-col gap-2">
            <Button variant="destructive" className="w-full" onClick={handleDelete}>Confirmer la suppression</Button>
            <Button variant="ghost" className="w-full" onClick={() => setDeleteModal({ open: false, id: null, bulk: false })}>Annuler</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}