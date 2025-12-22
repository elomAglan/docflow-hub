import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  Upload as UploadIcon, 
  FileText, 
  X, 
  Lock, // Corrigé ici
  Globe, 
  FilePlus,
  ImageIcon,
  FileSpreadsheet,
  FileCode
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { documentService } from '@/services/document.service';
import { cn } from '@/lib/utils';
// Supprimez l'import useAuth s'il n'existe pas et utilisez votre service ou contexte
// import { authService } from '@/services/auth.service'; 

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'svg'].includes(ext!)) return <ImageIcon className="w-8 h-8 text-blue-500" />;
  if (['xlsx', 'xls', 'csv'].includes(ext!)) return <FileSpreadsheet className="w-8 h-8 text-green-500" />;
  if (['pdf'].includes(ext!)) return <FileText className="w-8 h-8 text-red-500" />;
  return <FileCode className="w-8 h-8 text-slate-500" />;
};

export default function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();

  // RÉCUPÉRATION DU RÔLE (À adapter selon votre appli)
  // Exemple si vous stockez l'utilisateur dans le localStorage après le login
  const userJson = localStorage.getItem('user');
  const currentUser = userJson ? JSON.parse(userJson) : null;
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  const [files, setFiles] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [isDragging, setIsDragging] = useState(false);

  // Correction du typage : Utiliser React.DragEvent sans spécifier l'élément
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      const droppedFiles = Array.from(e.dataTransfer.files);
      setFiles((prev) => [...prev, ...droppedFiles]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast({
        title: 'Aucun fichier',
        description: 'Veuillez sélectionner au moins un document.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await documentService.upload({
        files,
        description,
        tags,
        visibility: isAdmin ? visibility : 'private',
      });

      toast({
        title: 'Succès',
        description: `${files.length} document(s) ajouté(s) avec succès.`,
      });

      navigate('/documents');
    } catch (error: any) {
      toast({
        title: 'Erreur d\'envoi',
        description: error.message || 'Une erreur est survenue.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <PageHeader
        title="Nouveau document"
        description="Ajoutez des fichiers à votre coffre-fort numérique."
      />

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
                onDrop={handleDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
              >
                <div className="p-4 rounded-full bg-primary/10 mb-4">
                  <FilePlus className="w-10 h-10 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Déposez vos documents ici</h3>
                <p className="text-sm text-muted-foreground mt-2 mb-6 max-w-xs">
                  PDF, DOCX, XLSX ou Images supportés.
                </p>
                <input
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                  accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg"
                />
                <div className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary/80">
                  Parcourir les fichiers
                </div>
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
                    <Button variant="ghost" size="sm" onClick={() => removeFile(index)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Paramètres</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Note optionnelle..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags</Label>
                <Input
                  id="tags"
                  placeholder="Facture, RH..."
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </div>

              {isAdmin && (
                <div className="pt-4 border-t space-y-3">
                  <Label>Visibilité</Label>
                  <RadioGroup value={visibility} onValueChange={(v: any) => setVisibility(v)}>
                    <div className={cn("flex items-center space-x-2 p-2 rounded-md border", visibility === 'private' && "bg-primary/5 border-primary")}>
                      <RadioGroupItem value="private" id="v-private" />
                      <Label htmlFor="v-private" className="flex items-center gap-2 font-normal cursor-pointer">
                        <Lock className="w-4 h-4 text-primary" /> Privé
                      </Label>
                    </div>
                    <div className={cn("flex items-center space-x-2 p-2 rounded-md border", visibility === 'public' && "bg-primary/5 border-primary")}>
                      <RadioGroupItem value="public" id="v-public" />
                      <Label htmlFor="v-public" className="flex items-center gap-2 font-normal cursor-pointer">
                        <Globe className="w-4 h-4 text-primary" /> Public (Compagnie)
                      </Label>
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