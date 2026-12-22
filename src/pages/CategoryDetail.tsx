import React, { useEffect, useState } from "react";
import type { Document } from "@/services/document.service";
import { saveBlob } from "@/lib/api";
import { inlineObjectUrl } from "@/lib/preview";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Download, X, Loader2,
  ChevronRight, Plus, Check, MoreVertical, 
  Edit2, Trash2, FolderOpen, Printer
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { documentService } from "@/services/document.service";
import { CategoryService, Category } from "@/services/category.service";
import { authService } from "@/services/authService";
import { cn } from "@/lib/utils";

const COLORS = [
  "bg-slate-900", "bg-red-500", "bg-orange-500", "bg-amber-500",
  "bg-emerald-500", "bg-blue-500", "bg-indigo-500", "bg-purple-500"
];

const CategoryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = ["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(authService.getRoleName()?.toUpperCase() || "");

  // -- STATES --
  const [cat, setCat] = useState<Category | null>(null);
  const [docs, setDocs] = useState<Document[]>([]);
  const [children, setChildren] = useState<Category[]>([]);
  const [breadcrumb, setBreadcrumb] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<{ doc: Document; url: string } | null>(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [newSub, setNewSub] = useState({ name: "", description: "", color: "bg-slate-900" });

  // -- HELPERS --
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

  // -- DATA FETCHING --
  const fetchData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [category, allDocs, subfolders, crumbs] = await Promise.all([
        CategoryService.getOne(id),
        documentService.getAll(),
        CategoryService.getChildren(id),
        CategoryService.getBreadcrumb(id),
      ]);
      setCat(category);
      setDocs(allDocs.filter((doc) => doc.category?.id === id));
      setChildren(subfolders);
      setBreadcrumb(crumbs);
    } catch (err) {
      toast.error("Erreur de chargement des données");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  // -- ACTIONS --
  const handleAddSubfolder = async () => {
    if (!newSub.name.trim()) return toast.error("Le nom est obligatoire");
    try {
      if (editingCat) {
        await CategoryService.update(editingCat.id, newSub);
        toast.success("Dossier mis à jour");
      } else {
        const created = await CategoryService.create({ ...newSub, parentId: id });
        setChildren([...children, created]);
        toast.success("Dossier créé avec succès");
      }
      setIsAddOpen(false);
      setEditingCat(null);
      setNewSub({ name: "", description: "", color: "bg-slate-900" });
      fetchData();
    } catch (err) {
      toast.error("Une erreur est survenue lors de l'opération");
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!confirm("Voulez-vous vraiment supprimer ce dossier et tout son contenu ?")) return;
    try {
      await CategoryService.delete(catId);
      setChildren(children.filter(c => c.id !== catId));
      toast.success("Dossier supprimé");
    } catch (err) {
      toast.error("Erreur lors de la suppression");
    }
  };

  const openEdit = (category: Category) => {
    setEditingCat(category);
    setNewSub({ 
      name: category.name, 
      description: category.description || "", 
      color: category.color || "bg-slate-900" 
    });
    setIsAddOpen(true);
  };

  const handleFile = async (doc: Document, isPreview: boolean) => {
    try {
      const blob = await documentService.downloadFile(doc.id);
      if (isPreview) {
        // Type MIME imposé (PDF / image) : un fichier HTML ou SVG ne peut pas s'exécuter
        const url = inlineObjectUrl(blob, doc.originalName) ?? URL.createObjectURL(new Blob([blob], { type: "application/octet-stream" }));
        setPreview({ doc, url });
      } else {
        saveBlob(blob, doc.originalName || "document");
      }
    } catch (err) {
      toast.error("Impossible de récupérer le fichier");
    }
  };

  const ColorPicker = ({ selected, onSelect }: { selected: string; onSelect: (color: string) => void }) => (
    <div className="flex flex-wrap gap-2 py-2">
      {COLORS.map(c => (
        <button
          key={c}
          type="button"
          onClick={() => onSelect(c)}
          className={cn(
            "w-5 h-5 rounded-full transition-all flex items-center justify-center", 
            c, 
            selected === c ? "ring-2 ring-offset-2 ring-slate-400 scale-110" : "opacity-40 hover:opacity-100"
          )}
        >
          {selected === c && <Check className="w-3 h-3 text-white" />}
        </button>
      ))}
    </div>
  );

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <Loader2 className="animate-spin text-slate-300 w-6 h-6" />
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-white overflow-hidden">
      
      {/* HEADER FIXE */}
      <div className="px-6 pt-6 pb-4 border-b border-slate-100 flex-shrink-0">
        <button 
          onClick={() => navigate('/categories')} 
          className="flex items-center text-[10px] font-black uppercase text-slate-400 hover:text-black mb-3 transition-colors"
        >
          <ArrowLeft className="w-3 h-3 mr-1" /> Retour
        </button>

        <div className="flex justify-between items-center">
          <div className="min-w-0">
            <nav className="flex items-center gap-1 text-[9px] text-slate-400 mb-0.5 uppercase font-bold tracking-tight overflow-hidden">
              {breadcrumb.map((crumb, i) => (
                <React.Fragment key={crumb.id}>
                  <span 
                    className="cursor-pointer hover:text-black whitespace-nowrap" 
                    onClick={() => navigate(`/categories/${crumb.id}`)}
                  >
                    {crumb.name}
                  </span>
                  {i < breadcrumb.length - 1 && <ChevronRight className="w-2 h-2 flex-shrink-0" />}
                </React.Fragment>
              ))}
            </nav>
            <h1 className="text-xl font-black uppercase tracking-tight text-slate-900 truncate">{cat?.name}</h1>
          </div>

          {isAdmin && (
            <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) setEditingCat(null); }}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-black text-white rounded-lg h-8 px-4 text-[10px] font-bold uppercase tracking-widest hover:bg-slate-800 transition-all shadow-sm">
                  <Plus className="w-3.5 h-3.5 mr-2" /> Nouveau dossier
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-sm rounded-xl p-6 bg-white border-none shadow-2xl">
                <DialogHeader className="mb-4 text-left">
                  <DialogTitle className="text-xs font-black uppercase tracking-widest text-slate-400">
                    {editingCat ? "Modifier le Dossier" : "Nouveau Dossier"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-slate-400 uppercase ml-1">Nom du dossier</label>
                    <Input 
                      value={newSub.name} 
                      onChange={e => setNewSub({...newSub, name: e.target.value})} 
                      className="h-10 bg-slate-50 border-none font-bold text-slate-700 focus-visible:ring-1 focus-visible:ring-black" 
                      placeholder="Ex: Factures" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-slate-400 uppercase ml-1">Couleur</label>
                    <ColorPicker selected={newSub.color} onSelect={(c) => setNewSub({...newSub, color: c})} />
                  </div>
                  <Button onClick={handleAddSubfolder} className="w-full h-10 bg-black text-white font-bold uppercase text-[10px] tracking-widest hover:bg-slate-800">
                    {editingCat ? "Enregistrer les modifications" : "Créer le dossier"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* ZONE DE CONTENU - SCROLLABLE */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/20">
        
        {/* DOSSIERS (GRID) */}
        {children.length > 0 && (
          <div className="px-6 pt-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
              {children.map((child) => (
                <div 
                  key={child.id} 
                  onClick={() => navigate(`/categories/${child.id}`)} 
                  className="relative flex flex-col items-center p-5 rounded-xl bg-white border border-slate-100 hover:border-black transition-all cursor-pointer shadow-sm group active:scale-95"
                >
                  {isAdmin && (
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" className="h-7 w-7 p-0 hover:bg-slate-100 rounded-full">
                            <MoreVertical className="w-4 h-4 text-slate-500" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36 bg-white p-1 rounded-lg shadow-xl border border-slate-100">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEdit(child); }} className="text-[10px] font-bold uppercase p-2.5 cursor-pointer hover:bg-slate-50 flex items-center gap-2">
                            <Edit2 className="w-3.5 h-3.5 text-blue-500" /> Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDeleteCategory(child.id); }} className="text-[10px] font-bold uppercase p-2.5 cursor-pointer text-red-600 hover:bg-red-50 flex items-center gap-2">
                            <Trash2 className="w-3.5 h-3.5 text-red-500" /> Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}

                  <img src="/png/folder.png" className="w-12 h-12 mb-3 group-hover:scale-105 transition-transform" alt="folder" />
                  <span className="text-[11px] font-black uppercase leading-tight tracking-tight w-full text-center text-slate-900 break-words">
                    {child.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DOCUMENTS (LISTE) */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Contenu du dossier</h2>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">{docs.length} documents</span>
          </div>
          
          <div className="space-y-2 pb-16">
            {docs.length > 0 ? (
              docs.map((doc) => (
                <div 
                  key={doc.id} 
                  onClick={() => handleFile(doc, true)} 
                  className="flex items-center justify-between p-3.5 bg-white border border-slate-100 rounded-xl hover:border-black cursor-pointer group transition-all shadow-sm"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img src={getFileIcon(doc.originalName)} className="w-8 h-8 object-contain" alt="ext" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase text-slate-800 truncate">{doc.originalName}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">
                        {(doc.size / 1024 / 1024).toFixed(2)} MB • {doc.originalName.split('.').pop()}
                      </p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={(e) => { e.stopPropagation(); handleFile(doc, false); }} 
                    className="h-9 w-9 text-slate-300 hover:text-black hover:bg-slate-50"
                  >
                    <Download className="w-4.5 h-4.5" />
                  </Button>
                </div>
              ))
            ) : (
              children.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24 opacity-20 italic">
                   <FolderOpen className="w-10 h-10 mb-2" />
                   <span className="text-[10px] font-bold uppercase tracking-widest">Dossier vide</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* APERÇU PDF PLEIN ÉCRAN */}
      {preview && (
        <div className="fixed inset-0 bg-neutral-950 z-[1000] flex flex-col animate-in fade-in duration-300">
          <div className="h-14 flex items-center justify-between px-5 bg-black text-white border-b border-white/5">
            <div className="flex items-center gap-3 overflow-hidden">
              <img src={getFileIcon(preview.doc.originalName)} className="w-5 h-5 flex-shrink-0" alt="icon" />
              <span className="text-[10px] font-bold uppercase tracking-widest truncate max-w-sm">
                {preview.doc.originalName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => window.print()} 
                className="h-9 text-white hover:bg-white/10 text-[9px] font-bold uppercase tracking-widest"
              >
                <Printer className="w-4 h-4 mr-2" /> Imprimer
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => {
                  URL.revokeObjectURL(preview.url);
                  setPreview(null);
                }} 
                className="h-9 w-9 hover:bg-red-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>
          <div className="flex-1 relative bg-neutral-900">
            {preview.doc.originalName.toLowerCase().endsWith(".pdf") ? (
              <object 
                data={`${preview.url}#view=FitH&toolbar=1`} 
                type="application/pdf" 
                className="w-full h-full"
              >
                <div className="flex items-center justify-center h-full text-white">
                  L'aperçu n'est pas disponible.
                </div>
              </object>
            ) : (
              <div className="w-full h-full flex items-center justify-center p-12">
                <img 
                  src={preview.url} 
                  className="max-w-full max-h-full object-contain shadow-2xl" 
                  alt="preview" 
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryDetail;