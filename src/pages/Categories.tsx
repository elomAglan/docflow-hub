import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, MoreVertical, ChevronRight, Trash2, Edit2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { CategoryService } from "@/services/category.service";
import { cn } from "@/lib/utils";
import { authService } from "@/services/authService";

// 🎨 Couleurs prédéfinies
const PRESET_COLORS = [
  "bg-slate-500", "bg-red-500", "bg-orange-500", "bg-amber-500",
  "bg-emerald-500", "bg-blue-500", "bg-indigo-500", "bg-purple-500",
  "bg-pink-500", "bg-rose-500", "bg-cyan-500"
];

const Categories = () => {
  const navigate = useNavigate();

  // 🔹 CORRECTION ROBUSTE : Gestion des majuscules/minuscules
  const roleName = authService.getRoleName()?.toUpperCase() || ""; 
  const isAdmin = roleName === "ADMIN" || roleName === "SUPER_ADMIN";

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  
  // États pour la création
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCat, setNewCat] = useState({
    name: "",
    description: "",
    color: "bg-blue-500"
  });

  // États pour la modification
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

  // 🔹 AJOUTER
  const handleAddCategory = async () => {
    if (!newCat.name.trim()) {
      toast.error("Le nom est obligatoire");
      return;
    }

    try {
      const res = await CategoryService.create(newCat);
      // On ajoute la nouvelle catégorie à la liste existante
      setCategories([res.data, ...categories]);
      toast.success("Catégorie ajoutée avec succès");
      setNewCat({ name: "", description: "", color: "bg-blue-500" });
      setIsAddOpen(false);
    } catch (error: any) {
      toast.error("Erreur lors de l'ajout (Vérifiez vos droits)");
    }
  };

  // 🔹 SUPPRIMER
  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Voulez-vous vraiment supprimer cette catégorie ?")) return;

    try {
      await CategoryService.delete(id);
      setCategories(categories.filter(c => c.id !== id));
      toast.success("Catégorie supprimée");
    } catch (error: any) {
      // Gestion des erreurs (ex: impossible de supprimer si contient des documents)
      const message = error.response?.data?.message || "Erreur lors de la suppression";
      toast.error(message);
    }
  };

  // 🔹 OUVRIR MODAL MODIF
  const handleEditClick = (e: React.MouseEvent, cat: any) => {
    e.stopPropagation();
    setEditCat({ ...cat }); // On clone l'objet pour éviter de modifier la liste directement
    setIsEditOpen(true);
  };

  // 🔹 SAUVEGARDER MODIF
  const handleUpdateCategory = async () => {
    if (!editCat || !editCat.name.trim()) return;

    try {
      const res = await CategoryService.update(editCat.id, {
        name: editCat.name,
        description: editCat.description,
        color: editCat.color
      });
      
      // Mise à jour locale de la liste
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

  const ColorPicker = ({ selectedColor, onSelect }: { selectedColor: string, onSelect: (color: string) => void }) => (
    <div className="flex flex-wrap gap-2 mt-2">
      {PRESET_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onSelect(color)}
          className={cn(
            "w-8 h-8 rounded-full transition-all border-2 flex items-center justify-center",
            color,
            selectedColor === color ? "border-black scale-110 shadow-sm" : "border-transparent hover:scale-105"
          )}
        >
          {selectedColor === color && <Check className="w-4 h-4 text-white" />}
        </button>
      ))}
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Catégories</h1>
          <p className="text-muted-foreground">
            Cliquez sur une catégorie pour voir ses documents.
          </p>
        </div>

        {/* BOUTON AJOUTER (Visible uniquement pour Admin) */}
        {isAdmin && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Nouvelle catégorie
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>Créer une nouvelle catégorie</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nom</label>
                  <Input
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    placeholder="Ex: Factures, Contrats..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Couleur distinctive</label>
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
                    placeholder="Courte description..."
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleAddCategory}>Enregistrer</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher une catégorie..."
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="rounded-md border bg-card">
        {loading ? (
          <div className="p-6 text-center text-muted-foreground">
            Chargement des catégories...
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-center">Documents</TableHead>
                {isAdmin && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.map((cat) => (
                <TableRow
                  key={cat.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => navigate(`/categories/${cat.id}`)}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-3 h-3 rounded-full shadow-sm", cat.color || "bg-slate-500")} />
                      {cat.name}
                    </div>
                  </TableCell>

                  <TableCell className="text-muted-foreground">
                    {cat.description || "—"}
                  </TableCell>

                  <TableCell className="text-center">
                    <Badge variant="secondary">{cat.count || 0}</Badge>
                  </TableCell>

                  {isAdmin && (
                    <TableCell className="text-right">
                      <div className="flex justify-end items-center gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>

                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="gap-2" onClick={(e) => handleEditClick(e, cat)}>
                              <Edit2 className="w-4 h-4" /> Modifier
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              className="gap-2 text-destructive focus:text-destructive"
                              onClick={(e) => handleDelete(e, cat.id)}
                            >
                              <Trash2 className="w-4 h-4" /> Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>

                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* 🔹 MODAL DE MODIFICATION (Qui manquait dans votre code original) */}
      {isAdmin && (
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier la catégorie</DialogTitle>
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
                  <label className="text-sm font-medium">Couleur distinctive</label>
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
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Annuler
              </Button>
              <Button onClick={handleUpdateCategory}>Mettre à jour</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Categories;