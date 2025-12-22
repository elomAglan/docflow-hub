import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Upload as UploadIcon, FileText, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { documentService } from '@/services/document.service';

export default function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  // Drag & drop
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles([...files, ...droppedFiles]);
  };

  // Sélection via input
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setFiles([...files, ...selectedFiles]);
    }
  };

  // Supprimer un fichier avant upload
  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  // Format taille fichier
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  // Upload via documentService
  const handleUpload = async () => {
    if (files.length === 0) {
      toast({
        title: 'Erreur',
        description: 'Veuillez sélectionner au moins un fichier',
        variant: 'destructive',
      });
      return;
    }

    try {
      await documentService.upload({
        files,
        title,
        description,
        tags,
        // userId, companyId si nécessaire
      });

      toast({
        title: 'Upload réussi',
        description: `${files.length} document(s) uploadé(s) avec succès`,
      });

      setTimeout(() => navigate('/documents'), 1500);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Échec de l\'upload',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Upload de Documents"
        description="Uploadez vos documents avec extraction OCR automatique"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upload Zone */}
        <div className="lg:col-span-2">
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:border-primary transition-colors cursor-pointer bg-muted/20"
              >
                <UploadIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">
                  Glissez vos fichiers ici ou cliquez pour sélectionner
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Formats supportés: PDF, DOCX, XLSX, Images
                </p>
                <input
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                  accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg"
                />
                <label htmlFor="file-upload">
                  <Button asChild variant="outline">
                    <span>Sélectionner des fichiers</span>
                  </Button>
                </label>
              </div>

              {/* Liste des fichiers sélectionnés */}
              {files.length > 0 && (
                <div className="mt-6 space-y-3">
                  <h4 className="font-medium">Fichiers sélectionnés ({files.length})</h4>
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <FileText className="w-8 h-8 text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{file.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeFile(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Formulaire métadonnées */}
        <div>
          <Card className="shadow-card">
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="title">Titre</Label>
                <Input
                  id="title"
                  placeholder="Nom du document"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Description du document"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="tags">Tags</Label>
                <Input
                  id="tags"
                  placeholder="finance, rapport, Q4 (séparés par virgules)"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Séparez les tags par des virgules
                </p>
              </div>

              <div className="pt-4 space-y-2">
                <Button
                  onClick={handleUpload}
                  disabled={files.length === 0}
                  className="w-full"
                >
                  <UploadIcon className="w-4 h-4 mr-2" />
                  Uploader {files.length > 0 && `(${files.length})`}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => navigate('/documents')}
                  className="w-full"
                >
                  Annuler
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
