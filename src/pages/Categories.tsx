import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, Search, MoreVertical, Trash2, Edit2, Check 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { CategoryService } from "@/services/category.service";
import { cn } from "@/lib/utils";
import { authService } from "@/services/authService";

const PRESET_COLORS = [
  "bg-slate-500", "bg-red-500", "bg-orange-500", "bg-amber-500",
  "bg-emerald-500", "bg-blue-500", "bg-indigo-500", "bg-purple-500",
  "bg-pink-500", "bg-rose-500", "bg-cyan-500"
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
    color: "bg-blue-500"
  });

  const [editCat, setEditCat] = useState<any | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await CategoryService.getAll();
      setCategories(res.data as any[]);
    } catch {
      toast.error("Erreur lors du chargement des catégories");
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
      const res = await CategoryService.create(newCat);
      setCategories([res.data, ...categories]);
      toast.success("Catégorie ajoutée");
      setNewCat({ name: "", description: "", color: "bg-blue-500" });
      setIsAddOpen(false);
    } catch (error: any) {
      toast.error("Erreur lors de l'ajout");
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
      const message = error.response?.data?.message || "Erreur lors de la suppression";
      toast.error(message);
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
      const res = await CategoryService.update(editCat.id, {
        name: editCat.name,
        description: editCat.description,
        color: editCat.color
      });
      setCategories(categories.map(c => c.id === editCat.id ? res.data : c));
      toast.success("Catégorie mise à jour");
      setIsEditOpen(false);
      setEditCat(null);
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const filtered = categories.filter(c =>
    c.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
            "w-6 h-6 rounded-full transition-all border-2 flex items-center justify-center",
            color,
            selectedColor === color ? "border-black scale-110 shadow-sm" : "border-transparent hover:scale-105"
          )}
        >
          {selectedColor === color && <Check className="w-3 h-3 text-white" />}
        </button>
      ))}
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catégories</h1>
        </div>

        {isAdmin && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                <Plus className="w-4 h-4" /> Nouveau
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nouvelle catégorie</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nom</label>
                  <Input
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    placeholder="Ex: Factures"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Couleur (Pastille)</label>
                  <ColorPicker
                    selectedColor={newCat.color}
                    onSelect={(color) => setNewCat({ ...newCat, color })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    value={newCat.description}
                    onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Annuler</Button>
                <Button onClick={handleAddCategory}>Enregistrer</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher..."
          className="pl-10 h-9"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="min-h-[200px]">
        {loading ? (
          <div className="text-center text-muted-foreground py-10">Chargement...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-muted-foreground py-10 border-2 border-dashed rounded-lg">
            Aucune catégorie.
          </div>
        ) : (
          /* GRILLE AVEC IMAGE PNG */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filtered.map((cat) => (
              <div
                key={cat.id}
                onClick={() => navigate(`/categories/${cat.id}`)}
                title={cat.description}
                className="group relative bg-transparent hover:bg-blue-50/50 border border-transparent hover:border-blue-100 rounded-xl p-3 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2"
              >
                {/* Menu Admin */}
                {isAdmin && (
                  <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-6 w-6">
                          <MoreVertical className="w-3 h-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2" onClick={(e) => handleEditClick(e, cat)}>
                          <Edit2 className="w-3 h-3" /> Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="gap-2 text-destructive focus:text-destructive"
                          onClick={(e) => handleDelete(e, cat.id)}
                        >
                          <Trash2 className="w-3 h-3" /> Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}

                {/* IMAGE PNG FOLDER */}
                <div className="relative transform transition-transform group-hover:scale-105 duration-200">
                  <img 
                    src="/png/folder.png" 
                    alt="Dossier" 
                    className="w-16 h-16 object-contain drop-shadow-sm" 
                  />
                  
                  {/* Badge Compteur */}
                  {getActiveCount(cat) > 0 && (
                     <Badge variant="secondary" className="absolute -bottom-1 -right-1 px-1.5 h-5 min-w-[1.2rem] text-[10px] flex items-center justify-center bg-white border shadow-md z-10">
                      {getActiveCount(cat)}
                     </Badge>
                  )}
                </div>

                {/* Nom et Pastille couleur */}
                <div className="w-full flex items-center justify-center gap-2 mt-1">
                  <div className={cn("w-2 h-2 rounded-full shrink-0 shadow-[0_0_4px_rgba(0,0,0,0.2)]", cat.color || "bg-slate-500")} />
                  <span className="text-sm font-medium truncate w-full text-slate-700 group-hover:text-blue-700">
                    {cat.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isAdmin && (
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier</DialogTitle>
            </DialogHeader>
            {editCat && (
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nom</label>
                  <Input
                    value={editCat.name}
                    onChange={(e) => setEditCat({ ...editCat, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Couleur</label>
                  <ColorPicker
                    selectedColor={editCat.color}
                    onSelect={(color) => setEditCat({ ...editCat, color })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    value={editCat.description}
                    onChange={(e) => setEditCat({ ...editCat, description: e.target.value })}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>Annuler</Button>
              <Button onClick={handleUpdateCategory}>Mettre à jour</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Categories;