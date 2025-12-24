import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

// Import de tes services existants
import { documentService, Document as DocumentType } from '@/services/document.service';
import { CategoryService } from "@/services/category.service";

const CategoryDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [categoryInfo, setCategoryInfo] = useState<any>(null);
  const [documents, setDocuments] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);

  // Utilitaire pour les icônes (identique à ton composant Documents)
  const getPreviewUrl = (doc: DocumentType) => {
    const ext = doc.originalName?.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf') return '/png/pdf.png';
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return '/png/image.png';
    if (['doc', 'docx'].includes(ext)) return '/png/word.png';
    if (['xls', 'xlsx', 'csv'].includes(ext)) return '/png/excel.png';
    if (['ppt', 'pptx'].includes(ext)) return '/png/power point.png';
    return '/png/file.png';
  };

  // Utilitaire pour la taille
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
  };

  const fetchData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      // On récupère les infos de la catégorie ET la liste de TOUS les documents
      const [catRes, allDocs] = await Promise.all([
        CategoryService.getOne(id),
        documentService.getAll()
      ]);

      setCategoryInfo(catRes.data);
      
      // Filtrage des documents appartenant à cette catégorie
      // On compare l'ID de la catégorie du document avec l'ID de l'URL
      const filteredDocs = allDocs.filter(doc => doc.category?.id === id);
      setDocuments(filteredDocs);
      
    } catch (err) {
      toast.error("Erreur lors du chargement des données");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleDownload = async (doc: DocumentType) => {
    try {
      const blob = await documentService.downloadFile(doc.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', doc.originalName || 'fichier');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error("Erreur de téléchargement");
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse text-muted-foreground">Chargement...</div>;

  if (!categoryInfo) {
    return (
      <div className="p-10 text-center space-y-4">
        <p className="text-muted-foreground">Catégorie non trouvée.</p>
        <Button onClick={() => navigate("/categories")}>Retour aux catégories</Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate("/categories")} className="rounded-full">
            <ArrowLeft className="w-4 h-4" />
          </Button>

          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <div className={`w-4 h-4 rounded-full ${categoryInfo.color || 'bg-primary'}`} />
              {categoryInfo.name}
            </h1>
            <p className="text-muted-foreground">
              {categoryInfo.description || "Aucune description"} • {documents.length} document(s)
            </p>
          </div>
        </div>
      </div>

      {/* Table des documents */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[400px]">Document</TableHead>
              <TableHead>Taille</TableHead>
              <TableHead>Date d'ajout</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {documents.length > 0 ? (
              documents.map((doc) => (
                <TableRow key={doc.id} className="group hover:bg-muted/30 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <img 
                        src={getPreviewUrl(doc)} 
                        alt="" 
                        className="w-8 h-8 object-contain"
                      />
                      <span className="truncate max-w-[300px]" title={doc.originalName}>
                        {doc.originalName}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="text-muted-foreground text-sm">
                    {formatFileSize(doc.size)}
                  </TableCell>
                  
                  <TableCell className="text-muted-foreground text-sm">
                    {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : "--"}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Voir"
                        onClick={async () => {
                            const blob = await documentService.downloadFile(doc.id);
                            window.open(window.URL.createObjectURL(blob), '_blank');
                        }}
                      >
                        <Eye className="w-4 h-4 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Télécharger"
                        onClick={() => handleDownload(doc)}
                      >
                        <Download className="w-4 h-4 text-primary" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-40 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                    <FileText className="w-10 h-10 opacity-20" />
                    <p>Aucun document dans cette catégorie.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default CategoryDetail;