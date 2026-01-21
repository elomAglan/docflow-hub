import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Upload as UploadIcon, 
  FileText, 
  X, 
  Lock, 
  Globe, 
  FilePlus,
  ImageIcon,
  FileSpreadsheet,
  FileCode,
  AlertCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { documentService } from '@/services/document.service';
import { CategoryService } from '@/services/category.service';
import { cn } from '@/lib/utils';

// --- COMPOSANT MINIATURE ---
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
    if (['xlsx', 'xls', 'csv'].includes(ext!)) return <FileSpreadsheet className="w-6 h-6 text-green-600" />;
    if (['pdf'].includes(ext!)) return <FileText className="w-6 h-6 text-red-600" />;
    return <FileCode className="w-6 h-6 text-slate-500" />;
  };

  return (
    <div className={cn(
      "w-12 h-12 rounded-md flex items-center justify-center border bg-muted shrink-0 overflow-hidden",
      isDuplicate && "border-destructive/50"
    )}>
      {renderIcon()}
    </div>
  );
};

interface Category {
  id: string;
  name: string;
}

export default function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const userJson = localStorage.getItem('user');
  const currentUser = userJson ? JSON.parse(userJson) : null;
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  // États
  const [files, setFiles] = useState<File[]>([]);
  const [tags, setTags] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [duplicates, setDuplicates] = useState<string[]>([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await CategoryService.getAll();
        setCategories(res.data as Category[]);
      } catch (err) {
        toast({ title: 'Erreur', description: 'Impossible de charger les catégories.', variant: 'destructive' });
      }
    };
    fetchCategories();
  }, [toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
      setDuplicates([]); // Reset des erreurs si on ajoute de nouveaux fichiers
    }
  };

  const removeFile = (index: number) => {
    const newFiles = [...files];
    const removedFile = newFiles.splice(index, 1)[0];
    setFiles(newFiles);
    setDuplicates(prev => prev.filter(name => name !== removedFile.name));
  };

  const handleUpload = async (replace = false) => {
    if (!categoryId) {
      toast({ title: 'Attention', description: 'Sélectionnez une catégorie.', variant: 'destructive' });
      return;
    }
    
    setIsUploading(true);
    try {
      await documentService.upload({
        files,
        tags,
        categoryId,
        visibility: isAdmin ? visibility : 'private',
        replace
      });

      toast({ title: 'Succès', description: 'Documents importés avec succès.' });
      navigate('/documents');
    } catch (error: any) {
      const errorData = error.response?.data;
      if (error.response?.status === 409 && errorData?.duplicates) {
        setDuplicates(errorData.duplicates);
        toast({ title: 'Doublons détectés', description: 'Certains fichiers existent déjà.', variant: 'destructive' });
      } else {
        toast({ title: 'Erreur', description: errorData?.message || error.message, variant: 'destructive' });
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <PageHeader title="Nouveau document" description="Ajoutez vos fichiers au coffre-fort numérique." />

      {/* Alerte Doublons */}
      {duplicates.length > 0 && (
        <Alert variant="destructive" className="bg-destructive/5 animate-in fade-in slide-in-from-top-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Attention : Doublons détectés</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>Les fichiers en rouge sont déjà présents dans cette catégorie.</p>
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" onClick={() => handleUpload(true)} disabled={isUploading}>
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                Remplacer les fichiers existants
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDuplicates([])}>Ignorer</Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Dropzone */}
          <Card className={cn(
            "border-2 border-dashed transition-all cursor-pointer",
            isDragging ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/20 hover:border-primary/50"
          )}>
            <label htmlFor="file-upload" className="flex flex-col items-center justify-center p-10 text-center cursor-pointer">
              <FilePlus className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold">Cliquez ou glissez vos documents</h3>
              <p className="text-xs text-muted-foreground mt-1">Images, PDF, Excel autorisés</p>
              <input type="file" multiple onChange={handleFileSelect} className="hidden" id="file-upload" />
            </label>
          </Card>

          {/* Liste des fichiers avec Scroll */}
          {files.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-xs font-bold uppercase text-muted-foreground tracking-wider">
                  Documents sélectionnés ({files.length})
                </h4>
                <Button variant="ghost" size="sm" className="text-xs h-7 text-destructive" onClick={() => setFiles([])}>Tout supprimer</Button>
              </div>

              {/* CONTENEUR DE SCROLL */}
              <div className="max-h-[500px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                {files.map((file, index) => {
                  const isDup = duplicates.includes(file.name);
                  return (
                    <div key={index} className={cn(
                      "flex items-center justify-between p-3 rounded-xl border bg-card shadow-sm transition-all",
                      isDup ? "border-destructive/50 bg-destructive/5" : "hover:border-primary/30"
                    )}>
                      <div className="flex items-center gap-4 overflow-hidden">
                        <FilePreviewItem file={file} isDuplicate={isDup} />
                        <div className="overflow-hidden">
                          <p className={cn("text-sm font-medium truncate max-w-[300px]", isDup && "text-destructive")}>
                            {file.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isDup && <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-2 py-1 rounded">DOUBLON</span>}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeFile(index)}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Paramètres */}
        <div className="space-y-6">
          <Card className="sticky top-6">
            <CardHeader><CardTitle className="text-lg">Détails de l'envoi</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Catégorie</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger><SelectValue placeholder="Choisir une catégorie" /></SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Mots-clés (tags)</Label>
                <Input placeholder="Séparés par des virgules" value={tags} onChange={(e) => setTags(e.target.value)} />
              </div>

              {isAdmin && (
                <div className="space-y-3 pt-2">
                  <Label>Visibilité</Label>
                  <RadioGroup value={visibility} onValueChange={(v: any) => setVisibility(v)} className="grid grid-cols-2 gap-2">
                    <div className={cn("flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all", visibility === 'private' && "border-primary bg-primary/5 text-primary")}>
                      <RadioGroupItem value="private" id="v-private" className="sr-only" />
                      <Label htmlFor="v-private" className="flex items-center gap-2 cursor-pointer font-medium"><Lock className="w-4 h-4" /> Privé</Label>
                    </div>
                    <div className={cn("flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all", visibility === 'public' && "border-primary bg-primary/5 text-primary")}>
                      <RadioGroupItem value="public" id="v-public" className="sr-only" />
                      <Label htmlFor="v-public" className="flex items-center gap-2 cursor-pointer font-medium"><Globe className="w-4 h-4" /> Public</Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              <Button 
                onClick={() => handleUpload(false)} 
                disabled={files.length === 0 || isUploading} 
                className="w-full h-12 text-md shadow-lg shadow-primary/20"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <UploadIcon className="w-5 h-5 mr-2" />
                    Lancer l'upload
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}