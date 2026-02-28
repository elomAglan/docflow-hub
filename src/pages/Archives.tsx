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
  const token = localStorage.getItem("token") || "";

  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState({ search: "", date: "" });

  // Modales (Style PrivateSpace)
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
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadArchives(); }, [loadArchives]);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch = !filters.search || doc.originalName?.toLowerCase().includes(filters.search.toLowerCase());
      const matchesDate = !filters.date || doc.updatedAt?.split("T")[0] === filters.date;
      return matchesSearch && matchesDate;
    });
  }, [documents, filters]);

  /* ======================= ACTIONS ======================= */

  const handleRestore = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => documentService.restoreArchive(id)));
      toast.success("Documents restaurés");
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
      
      {/* HEADER (Style PrivateSpace) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/documents")} 
                className="p-0 h-auto hover:bg-transparent text-slate-400 font-bold text-[10px] tracking-widest uppercase"
            >
                <ArrowLeft className="w-3 h-3 mr-1" /> Retour
            </Button>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            Archives <History className="w-6 h-6 text-slate-300" />
          </h1>
          <p className="text-slate-500 text-sm italic">Espace de stockage hors-ligne sécurisé</p>
        </div>
      </div>

      {/* TOOLBAR (Style PrivateSpace) */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="RECHERCHER DANS LES ARCHIVES..." 
              className="pl-9 bg-white border-slate-200 focus-visible:ring-slate-900 font-bold text-xs" 
              value={filters.search} 
              onChange={(e) => setFilters({...filters, search: e.target.value})} 
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
            <Input 
              type="date" 
              className="pl-9 bg-white border-slate-200 font-bold text-xs" 
              value={filters.date} 
              onChange={(e) => setFilters({...filters, date: e.target.value})} 
            />
          </div>
          <Button variant="outline" className="rounded-xl border-slate-200 text-[10px] font-black tracking-widest" onClick={() => setFilters({ search: "", date: "" })}>
            <RotateCcw className="w-3.5 h-3.5 mr-2" /> RÉINITIALISER
          </Button>
        </div>
        
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 bg-slate-900 p-2 px-4 rounded-xl animate-in slide-in-from-top-2">
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{selectedIds.size} sélectionné(s)</span>
            <div className="flex-1" />
            <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 text-[10px] font-black tracking-widest" onClick={() => handleRestore(Array.from(selectedIds))}>
                RESTAURER
            </Button>
            {isAdmin && (
                <Button size="sm" variant="destructive" onClick={() => setDeleteModal({ open: true, id: null, bulk: true })} className="bg-red-500 hover:bg-red-600 text-[10px] font-black tracking-widest">
                SUPPRIMER DÉFINITIVEMENT
                </Button>
            )}
            <Button size="icon" variant="ghost" className="text-slate-400 hover:text-white" onClick={() => setSelectedIds(new Set())}><X className="w-4 h-4" /></Button>
          </div>
        )}
      </div>

      {/* TABLEAU (Style PrivateSpace) */}
      <div className="flex-1 border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-sm">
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
                <th className="p-4 text-left text-[10px] font-black uppercase tracking-widest">Fichier</th>
                <th className="p-4 text-center text-[10px] font-black uppercase tracking-widest hidden md:table-cell">Details</th>
                <th className="p-4 text-center text-[10px] font-black uppercase tracking-widest">Date d'archive</th>
                <th className="p-4 text-right pr-6 text-[10px] font-black uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-slate-900 w-8 h-8" /></td></tr>
              ) : filteredDocs.length === 0 ? (
                <tr>
                    <td colSpan={5} className="py-32 text-center">
                        <History className="w-12 h-12 mx-auto text-slate-200 mb-4" />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aucun document dans la corbeille</p>
                    </td>
                </tr>
              ) : filteredDocs.map((doc) => (
                <tr key={doc.id} className={cn("group hover:bg-slate-50 transition-colors", selectedIds.has(doc.id) && "bg-slate-50/80")}>
                  <td className="p-4 text-center">
                    <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => {
                      const newSet = new Set(selectedIds);
                      newSet.has(doc.id) ? newSet.delete(doc.id) : newSet.add(doc.id);
                      setSelectedIds(newSet);
                    }} />
                  </td>
                  <td className="p-4 cursor-pointer" onClick={() => setPreview({ doc, loading: false })}>
                    <div className="flex items-center gap-3">
                      <img src={getFileIcon(doc.originalName)} className="w-8 h-8 object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-slate-900 truncate max-w-[250px] uppercase text-xs">{doc.originalName}</span>
                        <span className="text-[9px] text-slate-400 font-bold tracking-tighter uppercase">ID: {doc.id.slice(0, 8)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center hidden md:table-cell">
                    <div className="flex flex-col gap-1 items-center">
                        <Badge variant="outline" className="rounded-md font-bold text-[9px] text-slate-400 uppercase tracking-widest bg-white">
                            {doc.category?.name || "NON CLASSÉ"}
                        </Badge>
                        <span className="text-[10px] text-slate-400 font-bold">{formatFileSize(doc.size)}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded text-xs">
                        {new Date(doc.updatedAt || "").toLocaleDateString()}
                    </span>
                  </td>
                  <td className="p-4 text-right pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="rounded-xl"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 shadow-2xl rounded-2xl p-2 border-slate-100">
                        <DropdownMenuItem className="rounded-xl font-bold text-xs gap-2 py-3" onClick={() => handleRestore([doc.id])}>
                            <RotateCcw className="w-4 h-4 text-slate-400" /> RESTAURER
                        </DropdownMenuItem>
                        <DropdownMenuItem className="rounded-xl font-bold text-xs gap-2 py-3" onClick={() => setPreview({ doc, loading: false })}>
                            <AlertCircle className="w-4 h-4 text-slate-400" /> VOIR LES INFOS
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator className="my-2" />
                            <DropdownMenuItem onClick={() => setDeleteModal({ open: true, id: doc.id, bulk: false })} className="rounded-xl font-bold text-xs gap-2 py-3 text-red-600 focus:bg-red-50 focus:text-red-700">
                                <Trash2 className="w-4 h-4" /> SUPPRIMER DÉFINITIVEMENT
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

      {/* MODAL INFOS (Style PrivateSpace Preview) */}
      {preview.doc && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95">
            <div className="bg-slate-900 p-8 text-white flex flex-col items-center text-center relative">
                <Button variant="ghost" size="icon" className="absolute top-4 right-4 text-white/50 hover:text-white" onClick={() => setPreview({ doc: null, loading: false })}><X /></Button>
                <div className="w-20 h-20 bg-white/10 rounded-[2rem] flex items-center justify-center mb-4 backdrop-blur-md">
                    <img src={getFileIcon(preview.doc.originalName)} className="w-10 h-10" />
                </div>
                <h3 className="font-black text-xl uppercase tracking-tight truncate w-full px-4">{preview.doc.originalName}</h3>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mt-2">DÉTAILS DU FICHIER</p>
            </div>
            
            <div className="p-8 space-y-6 bg-white">
                <div className="grid grid-cols-2 gap-6">
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2"><Tag className="w-3 h-3" /> Catégorie</label>
                        <p className="font-bold text-slate-900 text-sm">{preview.doc.category?.name || "Non défini"}</p>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2"><Type className="w-3 h-3" /> Taille</label>
                        <p className="font-bold text-slate-900 text-sm">{formatFileSize(preview.doc.size)}</p>
                    </div>
                    <div className="col-span-2 border-t pt-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2"><Calendar className="w-3 h-3" /> Archivé le</label>
                        <p className="font-bold text-slate-900 text-sm">{new Date(preview.doc.updatedAt || "").toLocaleString()}</p>
                    </div>
                </div>

                <div className="pt-4 flex gap-3">
                    <Button className="flex-1 bg-slate-900 hover:bg-black text-white rounded-2xl h-14 font-black text-[11px] tracking-widest" onClick={() => { handleRestore([preview.doc!.id]); setPreview({ doc: null, loading: false }); }}>
                        RESTAURER LE FICHIER
                    </Button>
                </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL (Style PrivateSpace) */}
      <Dialog open={deleteModal.open} onOpenChange={(o) => setDeleteModal(p => ({...p, open: o}))}>
        <DialogContent className="rounded-[2.5rem] max-w-xs p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-red-600 p-8 text-center text-white flex flex-col items-center">
            <div className="w-16 h-16 bg-white/20 rounded-3xl flex items-center justify-center mb-4"><ShieldAlert className="w-8 h-8" /></div>
            <h3 className="font-black text-xl uppercase tracking-tighter">Supprimer ?</h3>
            <p className="text-red-100 text-[10px] font-bold mt-2 uppercase tracking-widest">Action irréversible</p>
          </div>
          <div className="p-6 bg-white flex flex-col gap-2">
            <Button variant="ghost" className="h-12 rounded-xl font-bold text-slate-500" onClick={() => setDeleteModal({ open: false, id: null, bulk: false })}>ANNULER</Button>
            <Button variant="destructive" className="h-12 bg-red-600 rounded-xl font-black text-xs tracking-widest" onClick={handleDelete}>SUPPRIMER À JAMAIS</Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}