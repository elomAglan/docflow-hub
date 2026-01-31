import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Upload as UploadIcon, X, Lock, Globe, FilePlus, 
  Loader2, FileText, FileSpreadsheet, FileCode, CheckCircle2, AlertCircle
} from 'lucide-react';
import { toast } from "sonner"; 
import { documentService } from '@/services/document.service';
import { CategoryService } from '@/services/category.service';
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
      "w-11 h-11 rounded-xl flex items-center justify-center border bg-slate-50 shrink-0 overflow-hidden transition-colors", 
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
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [isPrivate, setIsPrivate] = useState(true); 
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [duplicates, setDuplicates] = useState<string[]>([]);

  // Chargement des catégories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await CategoryService.getAll();
        setCategories(Array.isArray(data) ? data : []);
      } catch (err: any) {
        toast.error("Erreur de chargement des catégories");
      }
    };
    fetchCategories();
  }, []);

  const handleUpload = async (replace = false) => {
    if (files.length === 0) {
      toast.error("Veuillez choisir un fichier");
      return;
    }
    if (!categoryId) {
      toast.error("Sélectionnez une catégorie");
      return;
    }
    
    setIsUploading(true);
    try {
      await documentService.upload({
        files,
        tags,
        categoryId,
        visibility: canChangeVisibility && isPrivate ? 'private' : 'public',
        replace
      });
      toast.success(`${files.length} document(s) importé(s)`);
      navigate('/documents');
    } catch (error: any) {
      if (error.response?.status === 409) {
        setDuplicates(error.response.data.duplicates || []);
        toast.warning("Doublons détectés", {
          description: "Certains fichiers existent déjà.",
          action: {
            label: "Remplacer tout",
            onClick: () => handleUpload(true)
          },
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
      {/* HEADER ADOUCI */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">Nouveau document</h1>
        <p className="text-slate-500 text-sm font-medium">Archivez vos fichiers dans le coffre-fort numérique.</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-8">
          
          {/* ZONE DE DROP STYLE MODERNE */}
          <div 
            className={cn(
              "group relative border-2 border-dashed rounded-[2.5rem] transition-all duration-300 flex flex-col items-center justify-center p-16",
              isDragging 
                ? "border-slate-800 bg-slate-50/50 scale-[1.01]" 
                : "border-slate-200 bg-white hover:border-slate-400 hover:shadow-xl hover:shadow-slate-100"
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
              <div className="w-16 h-16 bg-slate-900 text-white rounded-[1.25rem] flex items-center justify-center shadow-2xl shadow-slate-300 mb-6 group-hover:scale-110 transition-transform duration-300">
                <FilePlus className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Glissez-déposez ici</h3>
              <p className="text-sm text-slate-400 mt-1 font-medium">ou cliquez pour parcourir vos dossiers</p>
            </label>
          </div>

          {/* LISTE DES FICHIERS */}
          {files.length > 0 && (
            <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center justify-between px-2">
                <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-[0.2em]">Sélection ({files.length})</h4>
                <button 
                  onClick={() => { setFiles([]); setDuplicates([]); }} 
                  className="text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors uppercase tracking-widest"
                >
                  Tout effacer
                </button>
              </div>
              
              <div className="grid gap-3">
                {files.map((file, index) => {
                  const isDuplicate = duplicates.includes(file.name);
                  return (
                    <div key={index} className={cn(
                      "group flex items-center justify-between p-4 rounded-3xl border bg-white transition-all hover:shadow-md",
                      isDuplicate ? "border-amber-200 bg-amber-50/20" : "border-slate-100"
                    )}>
                      <div className="flex items-center gap-4">
                        <FilePreviewItem file={file} isDuplicate={isDuplicate} />
                        <div className="flex flex-col">
                          <span className={cn("text-sm font-bold truncate max-w-[250px]", isDuplicate ? "text-amber-700" : "text-slate-700")}>
                            {file.name}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium uppercase tracking-tighter">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </div>
                        {isDuplicate && (
                          <div className="flex items-center gap-1.5 ml-2 px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                            <AlertCircle className="w-3 h-3" />
                            <span className="text-[9px] font-black uppercase">Existant</span>
                          </div>
                        )}
                      </div>
                      <Button 
                        variant="ghost" size="icon" 
                        className="rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all"
                        onClick={() => setFiles(files.filter((_, i) => i !== index))}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* PANNEAU DE CONFIGURATION LATÉRAL */}
        <div className="lg:col-span-2">
          <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] bg-slate-50/50 overflow-hidden sticky top-8">
            <CardHeader className="bg-white border-b border-slate-100 p-7">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Paramètres d'envoi</CardTitle>
            </CardHeader>
            <CardContent className="p-7 space-y-7">
              
              <div className="space-y-2.5">
                <Label className="text-[11px] font-black text-slate-500 uppercase ml-1">Destination</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="bg-white border-slate-200 rounded-2xl h-12 focus:ring-slate-200 shadow-sm font-medium">
                    <SelectValue placeholder="Choisir une catégorie..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id} className="py-3 focus:bg-slate-50">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm", cat.color || "bg-slate-400")} />
                          <span className="font-bold text-slate-700">{cat.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2.5">
                <Label className="text-[11px] font-black text-slate-500 uppercase ml-1">Étiquettes (Tags)</Label>
                <Input 
                  placeholder="Facture, RH, 2026..." 
                  className="bg-white border-slate-200 rounded-2xl h-12 focus:ring-slate-200 shadow-sm font-medium"
                  value={tags} 
                  onChange={(e) => setTags(e.target.value)} 
                />
              </div>

              {canChangeVisibility ? (
                <div 
                  className={cn(
                    "p-5 rounded-3xl border-2 transition-all cursor-pointer flex gap-4",
                    isPrivate ? "border-slate-800 bg-white shadow-xl shadow-slate-200" : "border-slate-200 bg-slate-100/40"
                  )}
                  onClick={() => setIsPrivate(!isPrivate)}
                >
                  <div className={cn(
                    "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all shadow-sm",
                    isPrivate ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500"
                  )}>
                    {isPrivate ? <Lock className="w-5 h-5" /> : <Globe className="w-5 h-5" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-black tracking-tight uppercase text-slate-800">Mode Privé</p>
                    <p className="text-[10px] text-slate-500 font-medium leading-tight mt-1 uppercase">
                      {isPrivate ? "Confidentiel" : "Public (Département)"}
                    </p>
                  </div>
                  <Checkbox 
                    checked={isPrivate} 
                    className="mt-1 border-slate-300 data-[state=checked]:bg-slate-900 data-[state=checked]:border-slate-900 rounded-lg w-5 h-5"
                  />
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-100/50 flex items-center gap-3">
                  <Globe className="w-4 h-4 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Publication publique</span>
                </div>
              )}

              <Button 
                onClick={() => handleUpload(false)} 
                disabled={files.length === 0 || isUploading} 
                className="w-full h-16 rounded-[1.5rem] bg-slate-900 hover:bg-slate-800 text-white font-black tracking-widest text-xs transition-all disabled:opacity-30 shadow-2xl shadow-slate-300 active:scale-[0.98]"
              >
                {isUploading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    ENREGISTRER
                  </div>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}