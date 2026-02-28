import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Download, X, Loader2, FileText,
  HardDrive, Folder, ChevronRight, Plus, Check,
  MoreVertical, Edit2, Trash2, FolderOpen, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from '@/components/layout/PageHeader';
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

  const [cat, setCat] = useState<any>(null);
  const [docs, setDocs] = useState<any[]>([]);
  const [children, setChildren] = useState<Category[]>([]);
  const [breadcrumb, setBreadcrumb] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<{ doc: any; url: string } | null>(null);

  // ÉTATS SÉPARÉS POUR ÉVITER LES BUGS
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newSub, setNewSub] = useState({ name: "", description: "", color: "bg-slate-900" });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editSub, setEditSub] = useState<any | null>(null);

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
      setDocs(allDocs.filter((doc: any) => doc.category?.id === id));
      setChildren(subfolders);
      setBreadcrumb(crumbs);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleAddSubfolder = async () => {
    if (!newSub.name.trim()) return toast.error("Nom obligatoire");
    try {
      const created = await CategoryService.create({ ...newSub, parentId: id });
      setChildren([...children, created]);
      setIsAddOpen(false);
      setNewSub({ name: "", description: "", color: "bg-slate-900" });
      toast.success("Sous-dossier créé");
    } catch (err: any) { toast.error("Erreur à la création"); }
  };

  const handleUpdateSubfolder = async () => {
    if (!editSub || !editSub.name.trim()) return;
    try {
      const updated = await CategoryService.update(editSub.id, {
        name: editSub.name,
        description: editSub.description,
        color: editSub.color
      });
      setChildren(children.map(c => c.id === editSub.id ? updated : c));
      setIsEditOpen(false);
      setEditSub(null);
      toast.success("Mis à jour avec succès");
    } catch (err: any) { toast.error("Erreur à la modification"); }
  };

  const handleDelete = async (e: React.MouseEvent, childId: string) => {
    e.stopPropagation();
    if (!confirm("Supprimer ce sous-dossier ?")) return;
    try {
      await CategoryService.delete(childId);
      setChildren(children.filter(c => c.id !== childId));
      toast.success("Supprimé");
    } catch (err: any) { toast.error("Erreur"); }
  };

  const handleFile = async (doc: any, isPreview: boolean) => {
    try {
      const blob = await documentService.downloadFile(doc.id);
      const url = URL.createObjectURL(blob);
      if (isPreview) setPreview({ doc, url });
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = doc.originalName;
        a.click();
      }
    } catch { toast.error("Échec du téléchargement"); }
  };

  const ColorPicker = ({ selected, onSelect }: any) => (
    <div className="flex flex-wrap gap-2 py-2">
      {COLORS.map(c => (
        <button
          key={c}
          type="button"
          onClick={() => onSelect(c)}
          className={cn("w-6 h-6 rounded-md transition-all", c, selected === c ? "ring-2 ring-offset-2 ring-slate-400 scale-110" : "opacity-60")}
        >
          {selected === c && <Check className="w-3 h-3 text-white mx-auto" />}
        </button>
      ))}
    </div>
  );

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Chargement...</span>
    </div>
  );

  return (
    <div className="h-full flex flex-col space-y-3 p-6 overflow-hidden">
      {/* Navigation & Header */}
      <div className="flex flex-col gap-2 flex-shrink-0">
        <button onClick={() => navigate(-1)} className="flex items-center text-[10px] font-black uppercase text-slate-400 hover:text-blue-600 transition-colors w-fit">
          <ArrowLeft className="w-3 h-3 mr-1" /> Retour
        </button>
        
        <div className="flex justify-between items-start">
          <div>
            <nav className="flex items-center gap-1 text-[10px] text-slate-400 mb-1 uppercase font-bold">
              {breadcrumb.map((crumb, i) => (
                <React.Fragment key={crumb.id}>
                  <span className={cn("cursor-pointer hover:text-slate-900", i === breadcrumb.length -1 && "text-blue-600")} onClick={() => navigate(`/categories/${crumb.id}`)}>
                    {crumb.name}
                  </span>
                  {i < breadcrumb.length - 1 && <ChevronRight className="w-2.5 h-2.5" />}
                </React.Fragment>
              ))}
            </nav>
            <PageHeader title={cat?.name} description={`${children.length} Dossiers · ${docs.length} Fichiers`} />
          </div>

          {isAdmin && (
             <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm h-9">
                    <Plus className="w-4 h-4 mr-2" /> Nouveau sous-dossier
                  </Button>
                </DialogTrigger>
                <DialogContent className="p-0 overflow-hidden border-none shadow-2xl rounded-xl">
                  <div className="bg-slate-900 p-6 text-white text-sm font-bold uppercase tracking-widest">Nouveau Sous-Dossier</div>
                  <div className="p-6 space-y-4 bg-white">
                    <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase">Nom</label><Input value={newSub.name} onChange={e => setNewSub({...newSub, name: e.target.value})} className="h-11 bg-slate-50 border-none" /></div>
                    <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase">Couleur</label><ColorPicker selected={newSub.color} onSelect={(c:any) => setNewSub({...newSub, color: c})} /></div>
                    <Button onClick={handleAddSubfolder} className="w-full h-11 bg-blue-600 hover:bg-blue-700">Créer</Button>
                  </div>
                </DialogContent>
             </Dialog>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-6 pb-10">
        {/* Grille Sous-dossiers */}
        {children.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] ml-1">Sous-Dossiers</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {children.map((child) => (
                <Card 
                  key={child.id} 
                  onClick={() => navigate(`/categories/${child.id}`)} 
                  className="group relative flex flex-col items-center p-4 transition-all hover:border-blue-200 cursor-pointer bg-white border-slate-100 shadow-sm active:scale-95"
                >
                  {isAdmin && (
                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                       <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl w-40">
                          <DropdownMenuItem onClick={e => { e.stopPropagation(); setEditSub({...child}); setIsEditOpen(true); }}>
                            <Edit2 className="w-3.5 h-3.5 mr-2" /> Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600 focus:bg-red-50" onClick={e => handleDelete(e, child.id)}>
                            <Trash2 className="w-3.5 h-3.5 mr-2" /> Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                  <img src="/png/folder.png" className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform" alt="folder" />
                  <div className="text-center w-full">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <div className={cn("w-2 h-2 rounded-full", child.color || "bg-slate-400")} />
                      <span className="text-[11px] font-bold uppercase truncate max-w-full tracking-tight">{child.name}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Liste Fichiers */}
        <div className="space-y-3">
          <h2 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] ml-1">Fichiers</h2>
          {docs.length > 0 ? (
            <Card className="border-slate-100 shadow-sm overflow-hidden">
              <div className="divide-y divide-slate-50">
                {docs.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-3 px-4 hover:bg-slate-50/50 group transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-blue-50 text-blue-500 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-700">{doc.originalName}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{(doc.size / 1024 / 1024).toFixed(2)} MB • PDF</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleFile(doc, true)} className="h-8 text-[10px] font-bold uppercase rounded-md border-slate-200">Aperçu</Button>
                      <Button variant="ghost" size="icon" onClick={() => handleFile(doc, false)} className="h-8 w-8 text-slate-400 hover:text-blue-600"><Download className="w-4 h-4" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            children.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 opacity-30 border-2 border-dashed rounded-3xl">
                <FolderOpen className="w-12 h-12 mb-2" />
                <p className="text-xs font-bold uppercase">Ce dossier est vide</p>
              </div>
            )
          )}
        </div>
      </div>

      {/* MODAL EDIT - Séparé */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="p-0 overflow-hidden border-none shadow-2xl rounded-xl">
          <div className="bg-slate-900 p-6 text-white text-sm font-bold uppercase flex items-center gap-2 tracking-widest">
            <Edit2 className="w-4 h-4" /> Modifier Dossier
          </div>
          {editSub && (
            <div className="p-6 space-y-4 bg-white">
              <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase">Nom</label><Input value={editSub.name} onChange={e => setEditSub({...editSub, name: e.target.value})} className="h-11 bg-slate-50 border-none font-bold text-slate-700" /></div>
              <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase">Couleur</label><ColorPicker selected={editSub.color} onSelect={(c:any) => setEditSub({...editSub, color: c})} /></div>
              <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 uppercase">Description</label><Input value={editSub.description || ""} onChange={e => setEditSub({...editSub, description: e.target.value})} className="h-11 bg-slate-50 border-none" /></div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setIsEditOpen(false)} className="flex-1">Annuler</Button>
                <Button onClick={handleUpdateSubfolder} className="flex-1 bg-slate-900 hover:bg-black">Sauvegarder</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Preview Fullscreen */}
      {preview && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex flex-col">
          <div className="p-4 flex justify-between items-center text-white border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-widest">{preview.doc.originalName}</span>
            <Button variant="ghost" onClick={() => setPreview(null)} className="text-white hover:bg-white/10"><X /></Button>
          </div>
          <div className="flex-1 overflow-auto p-4 flex justify-center">
            {preview.doc.originalName.toLowerCase().endsWith(".pdf") ? (
              <iframe src={preview.url} className="w-full max-w-5xl h-full rounded-lg bg-white shadow-2xl" />
            ) : (
              <img src={preview.url} className="max-w-full max-h-full object-contain rounded-lg" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryDetail;