import React, { useState, useEffect, useMemo, useCallback } from "react";
import type { Category } from "@/services/category.service";
import { useNavigate } from "react-router-dom";
import { 
  Plus, Search, MoreVertical, Trash2, Edit2, 
  Check, FolderOpen, Loader2, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageHeader } from '@/components/layout/PageHeader';
import { toast } from "sonner";
import { CategoryService } from "@/services/category.service";
import { authService } from "@/services/authService";
import { cn } from "@/lib/utils";

const PRESET_COLORS = [
  "bg-slate-900", "bg-red-500", "bg-orange-500", "bg-amber-500", 
  "bg-emerald-500", "bg-blue-500", "bg-indigo-500", "bg-purple-500"
];

const Categories = () => {
  const navigate = useNavigate();
  const roleName = useMemo(() => authService.getRoleName()?.toUpperCase() || "", []);
  const isAdmin = useMemo(() => ["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(roleName), [roleName]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCat, setNewCat] = useState({ name: "", description: "", color: "bg-slate-900" });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const data = await CategoryService.getAll();
      const roots = Array.isArray(data) ? data.filter(c => !c.parentId) : [];
      setCategories(roots);
    } catch (err) { 
      toast.error("Erreur de chargement"); 
    } finally { 
      setLoading(false); 
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const filtered = useMemo(() => {
    return categories.filter(c => 
      c.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [categories, searchTerm]);

  const handleAddCategory = async () => {
    if (!newCat.name.trim()) return toast.error("Nom obligatoire");
    try {
      const created = await CategoryService.create(newCat);
      setCategories(prev => [created, ...prev]);
      setIsAddOpen(false);
      setNewCat({ name: "", description: "", color: "bg-slate-900" });
      toast.success("Catégorie créée");
    } catch (err) { toast.error("Erreur lors de l'ajout"); }
  };

  const handleUpdateCategory = async () => {
    if (!editCat || !editCat.name.trim()) return;
    try {
      const updated = await CategoryService.update(editCat.id, {
        name: editCat.name,
        description: editCat.description,
        color: editCat.color
      });
      setCategories(prev => prev.map(c => c.id === editCat.id ? updated : c));
      setIsEditOpen(false);
      setEditCat(null);
      toast.success("Catégorie mise à jour");
    } catch (err) { toast.error("Erreur lors de la modification"); }
  };

  const handleDelete = useCallback(async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Supprimer ce dossier racine ?")) return;
    try {
      await CategoryService.delete(id);
      setCategories(prev => prev.filter(c => c.id !== id));
      toast.success("Supprimé");
    } catch (err) { toast.error("Erreur"); }
  }, []);

  const openEditModal = useCallback((e: React.MouseEvent, cat: Category) => {
    e.stopPropagation();
    setEditCat({ ...cat });
    setIsEditOpen(true);
  }, []);

  return (
    <div className="h-full flex flex-col space-y-3 overflow-hidden p-6 bg-white">
      <div className="flex-shrink-0">
        <PageHeader title="Catégories" description="Espaces de stockage racine et thématiques" />
      </div>

      <Card className="flex-shrink-0 shadow-sm border-slate-200 bg-slate-50/30">
        <CardContent className="p-2 px-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchCategories} className="h-9 bg-white border-slate-200">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
            
            {isAdmin && (
              <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogTrigger asChild>
                  {/* BOUTON BLACK & WHITE */}
                  <Button size="sm" className="h-9 bg-slate-950 hover:bg-black text-white border-none transition-colors">
                    <Plus className="w-4 h-4 mr-2" /> Nouveau dossier
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md p-0 overflow-hidden rounded-xl border-none shadow-2xl">
                  <div className="bg-slate-950 p-6 text-white text-lg font-bold uppercase">Nouveau dossier</div>
                  <div className="p-6 space-y-4 bg-white">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Nom</label>
                      <Input value={newCat.name} onChange={e => setNewCat({...newCat, name: e.target.value})} className="bg-slate-50 border-none h-11" placeholder="Ex: Finance" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Couleur</label>
                      <div className="flex flex-wrap gap-2.5 py-2">
                        {PRESET_COLORS.map(color => (
                          <button key={color} type="button" onClick={() => setNewCat({...newCat, color})} className={cn("w-7 h-7 rounded-md transition-all flex items-center justify-center hover:scale-110", color, newCat.color === color ? "ring-2 ring-offset-2 ring-slate-400 scale-110 shadow-sm" : "opacity-70")}>
                            {newCat.color === color && <Check className="w-3.5 h-3.5 text-white" />}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Button onClick={handleAddCategory} className="w-full h-11 bg-slate-950 hover:bg-black text-white">Créer le dossier</Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <div className="relative max-w-sm w-full">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input className="h-9 bg-white pl-9 border-slate-200 focus:ring-slate-950" placeholder="Rechercher..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-slate-950" />
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">Chargement...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 opacity-20"><FolderOpen className="w-16 h-16" /></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pb-4">
            {filtered.map((cat) => (
              <Card 
                key={cat.id} 
                onClick={() => navigate(`/categories/${cat.id}`)} 
                className="group relative flex flex-col items-center p-4 transition-all hover:shadow-md hover:border-slate-300 cursor-pointer border-slate-100 bg-white active:scale-95"
              >
                {isAdmin && (
                  <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-4 h-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40 rounded-xl">
                        <DropdownMenuItem onClick={e => openEditModal(e, cat)}><Edit2 className="w-3.5 h-3.5 mr-2" /> Modifier</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600 focus:bg-red-50" onClick={e => handleDelete(e, cat.id)}><Trash2 className="w-3.5 h-3.5 mr-2" /> Supprimer</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}

                <div className="relative mb-3 pt-2">
                  <img src="/png/folder.png" className="w-16 h-16 object-contain group-hover:scale-110 transition-transform duration-300" alt="folder" />
                  <div className={cn("absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm", cat.color || "bg-slate-400")} />
                </div>

                <div className="text-center w-full">
                  {/* Badge "Éléments" supprimé ici */}
                  <h3 className="text-[11px] font-bold uppercase truncate px-1 text-slate-700 group-hover:text-slate-950 transition-colors tracking-tight">{cat.name}</h3>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden rounded-xl border-none shadow-2xl">
          <div className="bg-slate-950 p-6 text-white text-lg font-bold uppercase flex items-center gap-2">
             <Edit2 className="w-5 h-5" /> Modifier Dossier
          </div>
          {editCat && (
            <div className="p-6 space-y-4 bg-white">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Nom</label>
                <Input value={editCat.name} onChange={e => setEditCat({...editCat, name: e.target.value})} className="bg-slate-50 border-none h-11 font-bold text-slate-700" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Couleur</label>
                <div className="flex flex-wrap gap-2.5 py-2">
                  {PRESET_COLORS.map(color => (
                    <button key={color} type="button" onClick={() => setEditCat({...editCat, color})} className={cn("w-7 h-7 rounded-md transition-all flex items-center justify-center hover:scale-110", color, editCat.color === color ? "ring-2 ring-offset-2 ring-slate-400 scale-110 shadow-sm" : "opacity-70")}>
                      {editCat.color === color && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setIsEditOpen(false)} className="flex-1 h-11 border-slate-200">Annuler</Button>
                <Button onClick={handleUpdateCategory} className="flex-1 h-11 bg-slate-950 hover:bg-black text-white font-bold text-xs uppercase">Mettre à jour</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Categories;