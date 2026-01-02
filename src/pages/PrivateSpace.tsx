import React, { useState, useEffect } from "react";
import { 
  Lock, Search, MoreVertical, Download, 
  Trash2, FilePlus, Filter, Loader2, X 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

// Import du service et de l'utilitaire d'icônes
import { personalDocumentsService, DocumentItem, getFileIcon } from "@/services/personalDocuments.service";
import { toast } from "sonner";

const CATEGORIES = ["RH", "Finance", "Direction"];

const PrivateSpace: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [category, setCategory] = useState(""); 
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const token = localStorage.getItem("token") || "";

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const data = await personalDocumentsService.getAll(token);
      setDocs(data || []);
    } catch (err) {
      console.error("Erreur chargement documents :", err);
      toast.error("Impossible de charger vos documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchDocs();
  }, [token]);

  // Filtrage
  const filteredDocs = docs.filter(doc => {
    const search = searchTerm.toLowerCase();
    return (
      doc.originalName?.toLowerCase().includes(search) ||
      (doc.description && doc.description.toLowerCase().includes(search)) ||
      (doc.category && doc.category.toLowerCase().includes(search))
    );
  });

  const handleDownload = async (doc: DocumentItem) => {
    try {
      await personalDocumentsService.download(doc.id, token, doc.originalName);
      toast.success("Téléchargement lancé");
    } catch (err) {
      toast.error("Erreur lors du téléchargement");
    }
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!confirm(`Voulez-vous vraiment supprimer "${doc.originalName}" ?`)) return;
    try {
      await personalDocumentsService.remove(doc.id, token);
      setDocs(current => current.filter(d => d.id !== doc.id));
      toast.success("Document supprimé");
    } catch (err) {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleUpload = async () => {
    if (!selectedFiles.length) return toast.error("Sélectionnez au moins un fichier.");

    try {
      setIsUploading(true);
      await personalDocumentsService.upload(selectedFiles, token, {
        category: category || undefined,
        description: description || undefined,
      });
      
      setModalOpen(false);
      resetForm();
      await fetchDocs();
      toast.success("Upload réussi !");
    } catch (err: any) {
      const errorMsg = err.response?.data?.message;
      toast.error(Array.isArray(errorMsg) ? errorMsg.join(", ") : errorMsg || "Erreur lors de l'envoi.");
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFiles([]);
    setCategory("");
    setDescription("");
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="space-y-6 p-4 md:p-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Lock className="w-8 h-8 text-blue-600" />
            Espace privé
          </h1>
          <p className="text-muted-foreground mt-1">
            Gestion sécurisée de vos documents personnels et confidentiels.
          </p>
        </div>
        <Button className="flex items-center gap-2 shadow-lg bg-blue-600 hover:bg-blue-700 transition-all" onClick={() => setModalOpen(true)}>
          <FilePlus className="w-4 h-4" />
          Ajouter un document
        </Button>
      </div>

      {/* Barre d'outils */}
      <div className="flex flex-col sm:flex-row gap-4 bg-card p-2 rounded-lg border shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un fichier..."
            className="pl-10 border-none shadow-none focus-visible:ring-0"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filtres
        </Button>
      </div>

      {/* Table des documents */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground font-semibold border-b text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Nom du document</th>
                <th className="px-6 py-4">Catégorie</th>
                <th className="px-6 py-4">Date d'ajout</th>
                <th className="px-6 py-4">Taille</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-2" />
                    <p className="text-muted-foreground">Synchronisation de vos fichiers...</p>
                  </td>
                </tr>
              ) : filteredDocs.length > 0 ? (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        {/* ✅ UTILISATION DE L'ICÔNE PNG ICI */}
                        <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-white border border-muted rounded-lg shadow-sm group-hover:scale-105 transition-transform">
                          <img 
                            src={getFileIcon(doc.originalName)} 
                            alt="ext" 
                            className="w-7 h-7 object-contain" 
                          />
                        </div>
                        <div className="flex flex-col overflow-hidden">
                          <span className="font-semibold text-foreground truncate max-w-[250px]" title={doc.originalName}>
                            {doc.originalName}
                          </span>
                          {doc.description && (
                            <span className="text-xs text-muted-foreground italic line-clamp-1">
                              {doc.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={doc.category ? "secondary" : "outline"} className="px-2 py-0.5 font-medium">
                        {doc.category || "Général"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {new Date(doc.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 font-mono text-[11px] text-muted-foreground">{formatSize(doc.size)}</td>
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => handleDownload(doc)} className="gap-2 cursor-pointer">
                            <Download className="w-4 h-4" /> Télécharger
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(doc)} className="gap-2 text-destructive focus:text-destructive cursor-pointer">
                            <Trash2 className="w-4 h-4" /> Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <div className="flex flex-col items-center gap-3 opacity-40">
                      <img src="/png/file.png" className="w-16 h-16 grayscale" alt="vide" />
                      <p className="text-lg font-medium">Aucun document dans cet espace</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Upload Shadcn UI */}
      <Dialog open={modalOpen} onOpenChange={(open) => !isUploading && setModalOpen(open)}>
        <DialogContent className="sm:max-w-[450px] p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-blue-600 p-6 text-white">
             <DialogHeader>
                <DialogTitle className="text-xl">Nouveau Document</DialogTitle>
                <p className="text-blue-100 text-sm">Ajoutez des fichiers à votre coffre-fort numérique.</p>
             </DialogHeader>
          </div>
          
          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="file-upload" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Sélection des fichiers</Label>
              <div className={`border-2 border-dashed rounded-xl p-4 transition-colors ${selectedFiles.length > 0 ? 'border-blue-400 bg-blue-50/50' : 'border-muted hover:border-blue-400'}`}>
                <Input 
                  id="file-upload" 
                  type="file" 
                  multiple 
                  className="hidden"
                  onChange={(e) => e.target.files && setSelectedFiles(Array.from(e.target.files))} 
                />
                <label htmlFor="file-upload" className="flex flex-col items-center gap-2 cursor-pointer">
                   {selectedFiles.length > 0 ? (
                     <p className="text-sm font-semibold text-blue-700">{selectedFiles.length} fichier(s) prêt(s)</p>
                   ) : (
                     <>
                      <FilePlus className="w-8 h-8 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Cliquez pour parcourir vos fichiers</p>
                     </>
                   )}
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category-select" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Catégorie</Label>
                <select 
                  id="category-select"
                  className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Sélectionner...</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-input" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description (optionnelle)</Label>
                <Input 
                  id="desc-input"
                  className="h-11 rounded-lg"
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Ex: Contrat de bail 2024" 
                />
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 bg-muted/30 border-t gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={isUploading}>
              Annuler
            </Button>
            <Button onClick={handleUpload} disabled={isUploading || !selectedFiles.length} className="bg-blue-600 hover:bg-blue-700 px-8">
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Traitement...
                </>
              ) : "Uploader maintenant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrivateSpace;