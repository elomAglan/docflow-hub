import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  Upload as UploadIcon, 
  FileText, 
  X, 
  Lock, 
  Globe, 
  FilePlus,
  ImageIcon,
  FileSpreadsheet,
  FileCode
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { documentService } from '@/services/document.service';
import { CategoryService } from '@/services/category.service';
import { cn } from '@/lib/utils';

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'svg'].includes(ext!)) return <ImageIcon className="w-8 h-8 text-blue-500" />;
  if (['xlsx', 'xls', 'csv'].includes(ext!)) return <FileSpreadsheet className="w-8 h-8 text-green-500" />;
  if (['pdf'].includes(ext!)) return <FileText className="w-8 h-8 text-red-500" />;
  return <FileCode className="w-8 h-8 text-slate-500" />;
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

  const [files, setFiles] = useState<File[]>([]);
  const [tags, setTags] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [isDragging, setIsDragging] = useState(false);

  // 🔹 Récupération des catégories au montage
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await CategoryService.getAll();
        setCategories(res.data as Category[]);
      } catch (err) {
        toast({ title: 'Erreur', description: 'Impossible de récupérer les catégories.', variant: 'destructive' });
      }
    };
    fetchCategories();
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const onDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setFiles(prev => [...prev, ...Array.from(e.target.files)]);
  };
  const removeFile = (index: number) => setFiles(files.filter((_, i) => i !== index));

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleUpload = async () => {
    if (!categoryId) {
      toast({ title: 'Catégorie manquante', description: 'Veuillez sélectionner une catégorie.', variant: 'destructive' });
      return;
    }
    if (files.length === 0) {
      toast({ title: 'Aucun fichier', description: 'Veuillez sélectionner au moins un document.', variant: 'destructive' });
      return;
    }

    try {
      await documentService.upload({
        files,
        tags,
        categoryId,
        visibility: isAdmin ? visibility : 'private',
      });

      toast({ title: 'Succès', description: `${files.length} document(s) ajouté(s) avec succès.` });
      navigate('/documents');
    } catch (error: any) {
      toast({ title: 'Erreur d\'envoi', description: error.message || 'Une erreur est survenue.', variant: 'destructive' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <PageHeader title="Nouveau document" description="Ajoutez vos fichiers au coffre-fort numérique." />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className={cn(
            "border-2 border-dashed transition-all duration-200 cursor-pointer",
            isDragging ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/20 bg-card hover:border-primary/50"
          )}>
            <CardContent className="p-0">
              <label 
                htmlFor="file-upload"
                className="flex flex-col items-center justify-center p-12 text-center cursor-pointer"
                onDrop={handleDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
              >
                <div className="p-4 rounded-full bg-primary/10 mb-4"><FilePlus className="w-10 h-10 text-primary" /></div>
                <h3 className="text-xl font-semibold">Déposez vos documents ici</h3>
                <p className="text-sm text-muted-foreground mt-2 mb-6 max-w-xs">PDF, DOCX, XLSX ou Images supportés.</p>
                <input type="file" multiple onChange={handleFileSelect} className="hidden" id="file-upload" accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg" />
                <div className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary/80">Parcourir les fichiers</div>
              </label>
            </CardContent>
          </Card>

          {files.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase text-muted-foreground">Fichiers à uploader ({files.length})</h4>
              <div className="grid gap-2">
                {files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg border bg-card shadow-sm">
                    <div className="flex items-center gap-3 overflow-hidden">
                      {getFileIcon(file.name)}
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium truncate max-w-[200px]">{file.name}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => removeFile(index)}><X className="w-4 h-4" /></Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-lg">Paramètres</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="category">Catégorie</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez une catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags</Label>
                <Input id="tags" placeholder="Facture, RH..." value={tags} onChange={(e) => setTags(e.target.value)} />
              </div>

              {isAdmin && (
                <div className="pt-4 border-t space-y-3">
                  <Label>Visibilité</Label>
                  <RadioGroup value={visibility} onValueChange={(v: any) => setVisibility(v)}>
                    <div className={cn("flex items-center space-x-2 p-2 rounded-md border", visibility === 'private' && "bg-primary/5 border-primary")}>
                      <RadioGroupItem value="private" id="v-private" />
                      <Label htmlFor="v-private" className="flex items-center gap-2 font-normal cursor-pointer"><Lock className="w-4 h-4 text-primary" /> Privé</Label>
                    </div>
                    <div className={cn("flex items-center space-x-2 p-2 rounded-md border", visibility === 'public' && "bg-primary/5 border-primary")}>
                      <RadioGroupItem value="public" id="v-public" />
                      <Label htmlFor="v-public" className="flex items-center gap-2 font-normal cursor-pointer"><Globe className="w-4 h-4 text-primary" /> Public (Compagnie)</Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              <Button onClick={handleUpload} disabled={files.length === 0} className="w-full mt-4">
                <UploadIcon className="w-4 h-4 mr-2" /> Uploader
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
