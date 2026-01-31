import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, Search, MoreVertical, Trash2, Edit2, Check, Folder 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogFooter, DialogTrigger 
} from "@/components/ui/dialog";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { CategoryService } from "@/services/category.service";
import { cn } from "@/lib/utils";
import { authService } from "@/services/authService";

const PRESET_COLORS = [
  "bg-slate-900", "bg-slate-500", "bg-red-500", "bg-orange-500", 
  "bg-amber-500", "bg-emerald-500", "bg-blue-500", "bg-indigo-500", 
  "bg-purple-500", "bg-pink-500", "bg-cyan-500"
];

const Categories = () => {
  const navigate = useNavigate();
  const roleName = authService.getRoleName()?.toUpperCase() || "";
  const isAdmin = roleName === "ADMIN" || roleName === "SUPER_ADMIN";

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCat, setNewCat] = useState({
    name: "",
    description: "",
    color: "bg-slate-900"
  });

  const [editCat, setEditCat] = useState<any | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await CategoryService.getAll();
      setCategories(Array.isArray(data) ? data : []);
    } catch (error: any) {
      toast.error(error.message || "Erreur lors du chargement des catégories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAddCategory = async () => {
    if (!newCat.name.trim()) {
      toast.error("Le nom est obligatoire");
      return;
    }
    try {
      const createdCategory = await CategoryService.create(newCat);
      setCategories((prev) => [createdCategory, ...prev]);
      toast.success("Catégorie ajoutée");
      setNewCat({ name: "", description: "", color: "bg-slate-900" });
      setIsAddOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de l'ajout");
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Voulez-vous vraiment supprimer cette catégorie ?")) return;
    try {
      await CategoryService.delete(id);
      setCategories(categories.filter(c => c.id !== id));
      toast.success("Catégorie supprimée");
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la suppression");
    }
  };

  const handleEditClick = (e: React.MouseEvent, cat: any) => {
    e.stopPropagation();
    setEditCat({ ...cat });
    setIsEditOpen(true);
  };

  const handleUpdateCategory = async () => {
    if (!editCat || !editCat.name.trim()) return;
    try {
      const updatedCat = await CategoryService.update(editCat.id, {
        name: editCat.name,
        description: editCat.description,
        color: editCat.color
      });
      setCategories(categories.map(c => c.id === editCat.id ? updatedCat : c));
      toast.success("Catégorie mise à jour");
      setIsEditOpen(false);
      setEditCat(null);
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la mise à jour");
    }
  };

  const filtered = Array.isArray(categories) 
    ? categories.filter(c => c.name?.toLowerCase().includes(searchTerm.toLowerCase()))
    : [];

  const getActiveCount = (cat: any) => {
    if (Array.isArray(cat.documents)) {
      return cat.documents.filter((d: any) => !d.archivedAt).length;
    }
    return cat.count || 0;
  };

  const ColorPicker = ({ selectedColor, onSelect }: { selectedColor: string, onSelect: (color: string) => void }) => (
    <div className="flex flex-wrap gap-2 mt-2">
      {PRESET_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onSelect(color)}
          className={cn(
            "w-7 h-7 rounded-full transition-all border-2 flex items-center justify-center",
            color,
            selectedColor === color ? "border-slate-950 scale-110 shadow-md" : "border-transparent hover:scale-105"
          )}
        >
          {selectedColor === color && <Check className="w-4 h-4 text-white" />}
        </button>
      ))}
    </div>
  );

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Catégories</h1>
          <p className="text-slate-500 text-sm mt-1">Organisez vos documents par thématiques</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-slate-900 hover:bg-black text-white px-6 rounded-xl shadow-lg transition-all">
              <Plus className="w-4 h-4" /> Nouvelle catégorie
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl border-none shadow-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Créer une catégorie</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 py-4">
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Nom du dossier</label>
                <Input
                  className="h-11 rounded-xl bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950"
                  value={newCat.name}
                  onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                  placeholder="Ex: Factures, Contrats..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Couleur distinctive</label>
                <ColorPicker
                  selectedColor={newCat.color}
                  onSelect={(color) => setNewCat({ ...newCat, color })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Description (Optionnel)</label>
                <Input
                  className="h-11 rounded-xl bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950"
                  value={newCat.description}
                  onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="ghost" className="rounded-xl" onClick={() => setIsAddOpen(false)}>Annuler</Button>
              <Button className="bg-slate-900 hover:bg-black text-white px-8 rounded-xl" onClick={handleAddCategory}>Créer</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Barre de recherche */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Rechercher une catégorie..."
          className="pl-10 h-11 bg-white border-slate-200 rounded-xl focus-visible:ring-slate-900 shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Grid de dossiers */}
      <div className="min-h-[300px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
             <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
             <p className="text-sm font-medium">Chargement des dossiers...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50/50">
            <Folder className="w-12 h-12 mx-auto text-slate-200 mb-4" />
            <p className="text-slate-500 font-medium">Aucune catégorie trouvée.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {filtered.map((cat) => (
              <div
                key={cat.id}
                onClick={() => navigate(`/categories/${cat.id}`)}
                className="group relative bg-white hover:bg-slate-50 border border-slate-100 hover:border-slate-200 rounded-2xl p-5 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-3 shadow-sm hover:shadow-md"
              >
                {isAdmin && (
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-white shadow-sm">
                          <MoreVertical className="w-4 h-4 text-slate-600" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-xl shadow-xl border-slate-100">
                        <DropdownMenuItem className="gap-2 py-2" onClick={(e) => handleEditClick(e, cat)}>
                          <Edit2 className="w-3.5 h-3.5" /> Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="gap-2 py-2 text-red-600 focus:text-red-600"
                          onClick={(e) => handleDelete(e, cat.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}

                <div className="relative transform transition-transform group-hover:scale-110 duration-300">
                  <img src="/png/folder.png" alt="Dossier" className="w-20 h-20 object-contain drop-shadow-sm" />
                  {getActiveCount(cat) > 0 && (
                     <Badge className="absolute -bottom-1 -right-1 px-2 h-6 min-w-[1.5rem] text-[11px] font-bold flex items-center justify-center bg-slate-900 text-white rounded-lg shadow-lg border-2 border-white">
                      {getActiveCount(cat)}
                     </Badge>
                  )}
                </div>

                <div className="w-full space-y-1">
                  <div className="flex items-center justify-center gap-2">
                    <div className={cn("w-2 h-2 rounded-full shrink-0 shadow-inner", cat.color || "bg-slate-900")} />
                    <span className="text-sm font-bold truncate text-slate-900 uppercase tracking-tight">
                      {cat.name}
                    </span>
                  </div>
                  {cat.description && (
                    <p className="text-[10px] text-slate-400 truncate px-2 leading-tight">
                      {cat.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="rounded-3xl border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Modifier la catégorie</DialogTitle>
          </DialogHeader>
          {editCat && (
            <div className="space-y-5 py-4">
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Nom</label>
                <Input
                  className="h-11 rounded-xl bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950"
                  value={editCat.name}
                  onChange={(e) => setEditCat({ ...editCat, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Couleur</label>
                <ColorPicker
                  selectedColor={editCat.color}
                  onSelect={(color) => setEditCat({ ...editCat, color })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Description</label>
                <Input
                  className="h-11 rounded-xl bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950"
                  value={editCat.description}
                  onChange={(e) => setEditCat({ ...editCat, description: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => setIsEditOpen(false)}>Annuler</Button>
            <Button className="bg-slate-900 hover:bg-black text-white px-8 rounded-xl" onClick={handleUpdateCategory}>Mettre à jour</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Categories;