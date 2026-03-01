import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  X, Lock, Globe, FilePlus, Loader2, FileText,
  FileSpreadsheet, FileCode, FolderTree, ChevronRight,
  Folder, Layers, ArrowRight
} from 'lucide-react';
import { toast } from "sonner";
import { documentService } from '@/services/document.service';
import { CategoryService, Category } from '@/services/category.service';
import { cn } from '@/lib/utils';
import { authService } from '@/services/authService';

/* ─── FILE PREVIEW ────────────────────────────────────────── */

const FilePreviewItem = ({ file, isDuplicate }: { file: File; isDuplicate: boolean }) => {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  const ext = file.name.split('.').pop()?.toLowerCase();

  return (
    <div className={cn(
      "w-11 h-11 rounded-xl flex items-center justify-center border bg-slate-50 shrink-0 overflow-hidden",
      isDuplicate ? "border-amber-200 bg-amber-50" : "border-slate-100"
    )}>
      {preview
        ? <img src={preview} alt="preview" className="w-full h-full object-cover" />
        : ['xlsx', 'xls', 'csv'].includes(ext!)
          ? <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
          : ext === 'pdf'
            ? <FileText className="w-5 h-5 text-rose-500" />
            : <FileCode className="w-5 h-5 text-slate-400" />
      }
    </div>
  );
};

/* ─── MAIN ────────────────────────────────────────────────── */

export default function Upload() {
  const navigate = useNavigate();
  const roleName = authService.getRoleName()?.toUpperCase() || "";
  const canChangeVisibility = ["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(roleName);

  const [files, setFiles]             = useState<File[]>([]);
  const [tags, setTags]               = useState('');
  const [isPrivate, setIsPrivate]     = useState(true);
  const [isDragging, setIsDragging]   = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [duplicates, setDuplicates]   = useState<string[]>([]);
  const [categories, setCategories]   = useState<Category[]>([]);
  const [selectionPath, setSelectionPath] = useState<string[]>([]);

  useEffect(() => {
    CategoryService.getAll()
      .then(setCategories)
      .catch(() => toast.error("Erreur de chargement des catégories"));
  }, []);

  const handleSelectionChange = (value: string, level: number) => {
    const newPath = selectionPath.slice(0, level);
    if (value) newPath[level] = value;
    setSelectionPath(newPath);
  };

  const addFiles = (incoming: FileList | File[]) =>
    setFiles(prev => [...prev, ...Array.from(incoming)]);

  const handleUpload = async (replace = false) => {
    const finalCategoryId = selectionPath[selectionPath.length - 1];
    if (!files.length)      return toast.error("Veuillez choisir un fichier");
    if (!finalCategoryId)   return toast.error("Sélectionnez une destination");

    setIsUploading(true);
    try {
      await documentService.upload({
        files, tags,
        categoryId: finalCategoryId,
        visibility: canChangeVisibility && isPrivate ? 'private' : 'public',
        replace,
      });
      toast.success("Importation réussie !");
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

  const finalCategoryId = selectionPath[selectionPath.length - 1];
  const ready = files.length > 0 && !!finalCategoryId;

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">

      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">
            Nouveau document
          </h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            Archivez vos fichiers dans le coffre-fort numérique.
          </p>
        </div>

        {/* ── BOUTON MULTI-DOSSIERS ── */}
        <button
          onClick={() => navigate('/upload-multi')}
          className="group flex items-center gap-3 px-5 py-3.5 rounded-2xl border-2 border-dashed border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-900 text-slate-500 hover:text-white transition-all duration-200 text-xs font-black uppercase tracking-widest"
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>Upload multi-dossiers</span>
          <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
        </button>
      </div>

      <div className="grid gap-10 lg:grid-cols-5 items-start">

        {/* ── GAUCHE ── */}
        <div className="lg:col-span-3 space-y-6">

          {/* Zone de drop */}
          <div
            className={cn(
              "group relative border-2 border-dashed rounded-[2.5rem] transition-all duration-300 flex flex-col items-center justify-center p-16",
              isDragging
                ? "border-slate-800 bg-slate-50/50 scale-[1.01]"
                : "border-slate-200 bg-white hover:border-slate-400 hover:shadow-xl hover:shadow-slate-100"
            )}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={e => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files); }}
          >
            <input
              type="file" multiple id="file-upload" className="hidden"
              onChange={e => e.target.files && addFiles(e.target.files)}
            />
            <label htmlFor="file-upload" className="flex flex-col items-center cursor-pointer text-center">
              <div className="w-16 h-16 bg-slate-900 text-white rounded-[1.25rem] flex items-center justify-center shadow-2xl mb-6 group-hover:scale-110 transition-transform duration-300">
                <FilePlus className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Glissez-déposez ici</h3>
              <p className="text-sm text-slate-400 mt-1 font-medium">ou cliquez pour parcourir</p>
            </label>
          </div>

          {/* Liste fichiers */}
          {files.length > 0 && (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {/* Barre info */}
              <div className="flex items-center justify-between px-1 mb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {files.length} fichier{files.length > 1 ? "s" : ""} sélectionné{files.length > 1 ? "s" : ""}
                </span>
                <button
                  onClick={() => setFiles([])}
                  className="text-[10px] font-bold text-slate-400 hover:text-red-500 uppercase tracking-wide transition-colors"
                >
                  Tout effacer
                </button>
              </div>

              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FilePreviewItem file={file} isDuplicate={duplicates.includes(file.name)} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate max-w-[220px] text-slate-700">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-tighter mt-0.5">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost" size="icon"
                    className="rounded-full hover:bg-red-50 hover:text-rose-500 shrink-0 ml-2"
                    onClick={() => setFiles(files.filter((_, i) => i !== index))}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── DROITE : panneau paramètres ── */}
        <div className="lg:col-span-2">
          <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] bg-slate-50/50 overflow-hidden sticky top-8">
            <CardHeader className="bg-white border-b border-slate-100 p-7">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                Paramètres d'envoi
              </CardTitle>
            </CardHeader>

            <CardContent className="p-7 space-y-7">

              {/* Sélection dossier hiérarchique */}
              <div className="space-y-3">
                <Label className="text-[11px] font-black text-slate-500 uppercase ml-1 flex items-center gap-2">
                  <FolderTree className="w-3 h-3" /> Emplacement
                </Label>

                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {[...Array(selectionPath.length + 1)].map((_, level) => {
                    const parentId = level === 0 ? null : selectionPath[level - 1];
                    const options = categories.filter(c =>
                      parentId ? c.parentId === parentId : !c.parentId
                    );
                    if (!options.length) return null;

                    return (
                      <div key={level} className="flex items-center gap-2 animate-in slide-in-from-left-2">
                        {level > 0 && <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />}
                        <div className="flex-1">
                          <Select
                            value={selectionPath[level] || ""}
                            onValueChange={val => handleSelectionChange(val, level)}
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
                                    {level === 0
                                      ? <span className={cn("w-2 h-2 rounded-full", opt.color || "bg-slate-400")} />
                                      : <Folder className="w-3 h-3 text-slate-400" />
                                    }
                                    {opt.name}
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

                {/* Fil d'ariane */}
                {selectionPath.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    {selectionPath.map((id, i) => {
                      const cat = categories.find(c => c.id === id);
                      return cat ? (
                        <span key={id} className="flex items-center gap-1 text-[10px] text-slate-500">
                          {i > 0 && <ChevronRight className="w-2.5 h-2.5 text-slate-300" />}
                          <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium">{cat.name}</span>
                        </span>
                      ) : null;
                    })}
                  </div>
                )}
              </div>

              {/* Tags */}
              <div className="space-y-2.5">
                <Label className="text-[11px] font-black text-slate-500 uppercase ml-1">
                  Étiquettes (Tags)
                </Label>
                <Input
                  placeholder="Facture, RH, 2026..."
                  className="bg-white border-slate-200 rounded-2xl h-12 shadow-sm"
                  value={tags}
                  onChange={e => setTags(e.target.value)}
                />
              </div>

              {/* Visibilité */}
              {canChangeVisibility && (
                <div
                  onClick={() => setIsPrivate(!isPrivate)}
                  className={cn(
                    "p-4 rounded-3xl border-2 transition-all cursor-pointer flex gap-4 items-center",
                    isPrivate ? "border-slate-800 bg-white" : "border-slate-200 bg-slate-100/40"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                    isPrivate ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500"
                  )}>
                    {isPrivate ? <Lock className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-black uppercase text-slate-800">Mode Privé</p>
                    <p className="text-[9px] text-slate-500 font-medium uppercase mt-0.5">
                      {isPrivate ? "Confidentiel — département uniquement" : "Visible par l'entreprise"}
                    </p>
                  </div>
                  <Checkbox checked={isPrivate} className="rounded-md" />
                </div>
              )}

              {/* Submit */}
              <Button
                onClick={() => handleUpload(false)}
                disabled={!ready || isUploading}
                className="w-full h-16 rounded-[1.5rem] bg-slate-900 hover:bg-slate-800 text-white font-black tracking-widest text-xs shadow-xl disabled:opacity-30 transition-all"
              >
                {isUploading
                  ? <Loader2 className="w-5 h-5 animate-spin" />
                  : files.length > 1
                    ? `ENREGISTRER (${files.length} FICHIERS)`
                    : "ENREGISTRER L'IMPORT"
                }
              </Button>

            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}