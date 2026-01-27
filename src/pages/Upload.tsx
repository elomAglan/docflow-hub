import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Upload as UploadIcon, 
  X, 
  Lock, 
  Globe, 
  FilePlus,
  AlertCircle,
  Loader2,
  RefreshCw,
  FileText,
  FileSpreadsheet,
  FileCode
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { documentService } from '@/services/document.service';
import { CategoryService } from '@/services/category.service';
import { cn } from '@/lib/utils';
import { authService } from '@/services/authService';

// --- MINIATURE DE FICHIER ---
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
    if (['xlsx', 'xls', 'csv'].includes(ext!)) return <FileSpreadsheet className="w-6 h-6 text-emerald-600" />;
    if (['pdf'].includes(ext!)) return <FileText className="w-6 h-6 text-rose-600" />;
    return <FileCode className="w-6 h-6 text-slate-500" />;
  };

  return (
    <div className={cn(
      "w-12 h-12 rounded-lg flex items-center justify-center border bg-muted shrink-0 overflow-hidden shadow-sm", 
      isDuplicate && "border-destructive/50 bg-destructive/5"
    )}>
      {renderIcon()}
    </div>
  );
};

interface Category { id: string; name: string; }

export default function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const roleName = authService.getRoleName()?.toUpperCase() || "";
  const canChangeVisibility = ["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(roleName);

  // --- ÉTATS ---
  const [files, setFiles] = useState<File[]>([]);
  const [tags, setTags] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  
  // ✅ PAR DÉFAUT SUR MODE PRIVÉ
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
        toast({ title: 'Erreur', description: err.message, variant: 'destructive' });
      }
    };
    fetchCategories();
  }, [toast]);

  const handleUpload = async (replace = false) => {
    if (!categoryId) {
      toast({ title: 'Catégorie manquante', description: 'Veuillez choisir un dossier de destination.', variant: 'destructive' });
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
      toast({ title: 'Importation réussie', description: `${files.length} fichier(s) ajouté(s).` });
      navigate('/documents');
    } catch (error: any) {
      if (error.response?.status === 409) {
        setDuplicates(error.response.data.duplicates || []);
      } else {
        toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 animate-in fade-in duration-500">
      <PageHeader title="Nouveau document" description="Sécurisez vos fichiers dans le coffre-fort numérique." />

      {duplicates.length > 0 && (
        <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 shadow-sm">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="font-bold">Attention : Doublons détectés</AlertTitle>
          <AlertDescription className="mt-3 flex items-center gap-3">
            <span className="text-sm">Certains fichiers existent déjà. Remplacer ?</span>
            <Button size="sm" variant="destructive" className="h-8" onClick={() => handleUpload(true)}>
              <RefreshCw className="w-3.5 h-3.5 mr-2" /> Oui, remplacer
            </Button>
            <Button size="sm" variant="outline" className="h-8" onClick={() => setDuplicates([])}>Annuler</Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* ZONE DE DROP AMÉLIORÉE */}
          <Card 
            className={cn(
              "border-2 border-dashed transition-all relative overflow-hidden",
              isDragging ? "border-blue-500 bg-blue-50/50 scale-[1.01] shadow-lg" : "border-slate-200 hover:border-slate-300 bg-slate-50/30"
            )}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files) setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
            }}
          >
            <label htmlFor="file-upload" className="flex flex-col items-center justify-center p-14 text-center cursor-pointer">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-4">
                <FilePlus className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-700">Déposez vos documents ici</h3>
              <p className="text-sm text-slate-500 mt-1">Ou cliquez pour parcourir vos fichiers</p>
              <input type="file" multiple onChange={(e) => e.target.files && setFiles(prev => [...prev, ...Array.from(e.target.files!)])} className="hidden" id="file-upload" />
            </label>
          </Card>

          {/* LISTE DES FICHIERS */}
          {files.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-widest">Fichiers à uploader ({files.length})</h4>
                <Button variant="ghost" size="sm" className="h-8 text-xs text-rose-600 hover:bg-rose-50" onClick={() => setFiles([])}>Tout retirer</Button>
              </div>
              <div className="grid gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {files.map((file, index) => (
                  <div key={index} className={cn(
                    "flex items-center justify-between p-3 rounded-xl border bg-white shadow-sm transition-all",
                    duplicates.includes(file.name) ? "border-rose-200 bg-rose-50/30" : "hover:border-blue-200"
                  )}>
                    <div className="flex items-center gap-4">
                      <FilePreviewItem file={file} isDuplicate={duplicates.includes(file.name)} />
                      <div className="overflow-hidden">
                        <p className={cn("text-sm font-semibold truncate max-w-[250px]", duplicates.includes(file.name) && "text-rose-700")}>{file.name}</p>
                        <p className="text-[11px] text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-rose-600" onClick={() => setFiles(files.filter((_, i) => i !== index))}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR PARAMÈTRES */}
        <div className="space-y-6">
          <Card className="sticky top-6 border-slate-200 shadow-xl shadow-slate-200/50">
            <CardHeader><CardTitle className="text-lg font-bold">Détails de l'importation</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-500 uppercase">Catégorie de destination</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="h-11 shadow-sm"><SelectValue placeholder="Choisir un dossier..." /></SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-500 uppercase">Tags associés</Label>
                <Input placeholder="facture, 2024, urgent..." className="h-11 shadow-sm" value={tags} onChange={(e) => setTags(e.target.value)} />
              </div>

              {/* UX FRIENDLY CHECKBOX BLOCK */}
              {canChangeVisibility ? (
                <div 
                  className={cn(
                    "relative flex items-start space-x-3 p-4 rounded-xl border-2 transition-all cursor-pointer",
                    isPrivate ? "border-blue-600 bg-blue-50/50" : "border-slate-100 bg-slate-50/30"
                  )}
                  onClick={() => setIsPrivate(!isPrivate)}
                >
                  <Checkbox 
                    id="private-mode" 
                    checked={isPrivate} 
                    onCheckedChange={(val) => setIsPrivate(val as boolean)}
                    className="mt-1 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  />
                  <div className="grid gap-1.5 leading-none">
                    <label htmlFor="private-mode" className="text-sm font-bold flex items-center gap-2 cursor-pointer text-slate-700">
                      {isPrivate ? <Lock className="w-3.5 h-3.5 text-blue-600" /> : <Globe className="w-3.5 h-3.5 text-slate-400" />}
                      Mode de visibilité privé
                    </label>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      {isPrivate 
                        ? "Seuls vous-même pouriez voir ce fichier." 
                        : "Autorisés du département pourront consulter ce fichier."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex items-center gap-3">
                  <Globe className="w-5 h-5 text-slate-400" />
                  <p className="text-[11px] text-slate-500">Votre rôle limite la publication au mode <b>Public</b>.</p>
                </div>
              )}

              <Button 
                onClick={() => handleUpload(false)} 
                disabled={files.length === 0 || isUploading} 
                className="w-full h-12 text-md font-bold bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"
              >
                {isUploading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <UploadIcon className="w-5 h-5 mr-2" />}
                {isUploading ? "Importation..." : "Lancer l'importation"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}