import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  X, Lock, Globe, FilePlus, Loader2, FileText, 
  FileSpreadsheet, FileCode, CheckCircle2, AlertCircle,
  FolderTree, ChevronRight, Folder
} from 'lucide-react';
import { toast } from "sonner"; 
import { documentService } from '@/services/document.service';
import { CategoryService, Category } from '@/services/category.service';
import { cn } from '@/lib/utils';
import { authService } from '@/services/authService';

// --- APERÇU DES FICHIERS ---
const FilePreviewItem = ({ file, isDuplicate }: { file: File, isDuplicate: boolean }) => {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  const renderIcon = () => {
    if (preview) return <img src={preview} alt="preview" className="w-full h-full object-cover" />;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (['xlsx', 'xls', 'csv'].includes(ext!)) return <FileSpreadsheet className="w-5 h-5 text-emerald-500" />;
    if (['pdf'].includes(ext!)) return <FileText className="w-5 h-5 text-rose-500" />;
    return <FileCode className="w-5 h-5 text-slate-400" />;
  };

  return (
    <div className={cn(
      "w-11 h-11 rounded-xl flex items-center justify-center border bg-slate-50 shrink-0 overflow-hidden", 
      isDuplicate ? "border-amber-200 bg-amber-50" : "border-slate-100"
    )}>
      {renderIcon()}
    </div>
  );
};

export default function Upload() {
  const navigate = useNavigate();
  const roleName = authService.getRoleName()?.toUpperCase() || "";
  const canChangeVisibility = ["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(roleName);

  // --- ÉTATS ---
  const [files, setFiles] = useState<File[]>([]);
  const [tags, setTags] = useState('');
  const [isPrivate, setIsPrivate] = useState(true); 
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  
  // Gestion de la hiérarchie : [id_racine, id_sous, id_sous_sous...]
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectionPath, setSelectionPath] = useState<string[]>([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await CategoryService.getAll();
        setCategories(data);
      } catch (err) {
        toast.error("Erreur de chargement des catégories");
      }
    };
    fetchCategories();
  }, []);

  // Gérer le changement de sélection à un niveau spécifique
  const handleSelectionChange = (value: string, level: number) => {
    const newPath = selectionPath.slice(0, level); // On garde les parents
    if (value) newPath[level] = value; // On ajoute la nouvelle sélection
    setSelectionPath(newPath);
  };

  const handleUpload = async (replace = false) => {
    const finalCategoryId = selectionPath[selectionPath.length - 1];
    
    if (files.length === 0) return toast.error("Veuillez choisir un fichier");
    if (!finalCategoryId) return toast.error("Sélectionnez une destination");

    setIsUploading(true);
    try {
      await documentService.upload({
        files,
        tags,
        categoryId: finalCategoryId,
        visibility: canChangeVisibility && isPrivate ? 'private' : 'public',
        replace
      });
      toast.success("Importation réussie");
      navigate('/documents');
    } catch (error: any) {
      if (error.response?.status === 409) {
        setDuplicates(error.response.data.duplicates || []);
        toast.warning("Doublons détectés", {
          action: { label: "Remplacer tout", onClick: () => handleUpload(true) },
        });
      } else {
        toast.error(error.message || "Erreur lors de l'envoi");
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-10 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">Nouveau document</h1>
        <p className="text-slate-500 text-sm font-medium">Archivez vos fichiers dans le coffre-fort numérique.</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-5 items-start">
        <div className="lg:col-span-3 space-y-8">
          {/* ZONE DE DROP */}
          <div 
            className={cn(
              "group relative border-2 border-dashed rounded-[2.5rem] transition-all duration-300 flex flex-col items-center justify-center p-16",
              isDragging ? "border-slate-800 bg-slate-50/50 scale-[1.01]" : "border-slate-200 bg-white hover:border-slate-400 hover:shadow-xl hover:shadow-slate-100"
            )}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files) setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
            }}
          >
            <input 
              type="file" multiple id="file-upload" className="hidden" 
              onChange={(e) => e.target.files && setFiles(prev => [...prev, ...Array.from(e.target.files!)])} 
            />
            <label htmlFor="file-upload" className="flex flex-col items-center cursor-pointer text-center">
              <div className="w-16 h-16 bg-slate-900 text-white rounded-[1.25rem] flex items-center justify-center shadow-2xl mb-6 group-hover:scale-110 transition-transform duration-300">
                <FilePlus className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Glissez-déposez ici</h3>
              <p className="text-sm text-slate-400 mt-1 font-medium">ou cliquez pour parcourir</p>
            </label>
          </div>

          {/* LISTE DES FICHIERS */}
          {files.length > 0 && (
             <div className="grid gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-4 rounded-3xl border border-slate-100 bg-white shadow-sm">
                    <div className="flex items-center gap-4">
                      <FilePreviewItem file={file} isDuplicate={duplicates.includes(file.name)} />
                      <div className="flex flex-col">
                        <span className="text-sm font-bold truncate max-w-[200px] text-slate-700">{file.name}</span>
                        <span className="text-[10px] text-slate-400 uppercase tracking-tighter">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="rounded-full hover:text-rose-500" onClick={() => setFiles(files.filter((_, i) => i !== index))}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
             </div>
          )}
        </div>

        {/* PANNEAU LATÉRAL CONFIGURÉ POUR LES GRANDS NOMBRES DE DOSSIERS */}
        <div className="lg:col-span-2">
          <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] bg-slate-50/50 overflow-hidden sticky top-8">
            <CardHeader className="bg-white border-b border-slate-100 p-7">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Paramètres d'envoi</CardTitle>
            </CardHeader>
            <CardContent className="p-7 space-y-7">
              
              {/* SÉLECTION HIÉRARCHIQUE DES DOSSIERS */}
              <div className="space-y-3">
                <Label className="text-[11px] font-black text-slate-500 uppercase ml-1 flex items-center gap-2">
                  <FolderTree className="w-3 h-3" /> Emplacement (Hiérarchie)
                </Label>
                
                {/* Zone défilante pour ne pas déborder */}
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {[...Array(selectionPath.length + 1)].map((_, level) => {
                    const parentId = level === 0 ? null : selectionPath[level - 1];
                    const options = categories.filter(c => parentId ? c.parentId === parentId : !c.parentId);

                    if (options.length === 0) return null;

                    return (
                      <div key={level} className="flex items-center gap-2 animate-in slide-in-from-left-2">
                        {level > 0 && <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />}
                        <div className="flex-1">
                          <Select 
                            value={selectionPath[level] || ""} 
                            onValueChange={(val) => handleSelectionChange(val, level)}
                          >
                            <SelectTrigger className={cn(
                              "bg-white border-slate-200 rounded-2xl shadow-sm font-medium",
                              level === 0 ? "h-12" : "h-10 text-xs"
                            )}>
                              <SelectValue placeholder={level === 0 ? "Dossier racine..." : "Sous-dossier..."} />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-slate-100 max-h-[250px]">
                              {options.map(opt => (
                                <SelectItem key={opt.id} value={opt.id}>
                                  <div className="flex items-center gap-2">
                                    {level === 0 ? (
                                      <div className={cn("w-2 h-2 rounded-full", opt.color || "bg-slate-400")} />
                                    ) : (
                                      <Folder className="w-3 h-3 text-slate-400" />
                                    )}
                                    <span>{opt.name}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* TAGS */}
              <div className="space-y-2.5">
                <Label className="text-[11px] font-black text-slate-500 uppercase ml-1">Étiquettes (Tags)</Label>
                <Input 
                  placeholder="Facture, RH, 2026..." 
                  className="bg-white border-slate-200 rounded-2xl h-12 shadow-sm"
                  value={tags} 
                  onChange={(e) => setTags(e.target.value)} 
                />
              </div>

              {/* VISIBILITÉ */}
              {canChangeVisibility && (
                <div 
                  className={cn(
                    "p-4 rounded-3xl border-2 transition-all cursor-pointer flex gap-4 items-center",
                    isPrivate ? "border-slate-800 bg-white" : "border-slate-200 bg-slate-100/40"
                  )}
                  onClick={() => setIsPrivate(!isPrivate)}
                >
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", isPrivate ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500")}>
                    {isPrivate ? <Lock className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-black uppercase text-slate-800">Mode Privé</p>
                    <p className="text-[9px] text-slate-500 font-medium uppercase mt-0.5">{isPrivate ? "Confidentiel" : "Public"}</p>
                  </div>
                  <Checkbox checked={isPrivate} className="rounded-md" />
                </div>
              )}

              <Button 
                onClick={() => handleUpload(false)} 
                disabled={files.length === 0 || isUploading || selectionPath.length === 0} 
                className="w-full h-16 rounded-[1.5rem] bg-slate-900 hover:bg-slate-800 text-white font-black tracking-widest text-xs shadow-xl disabled:opacity-30"
              >
                {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : "ENREGISTRER L'IMPORT"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}