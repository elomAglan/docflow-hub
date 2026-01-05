import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, Download, Eye, FileText, X, Loader2, AlertCircle 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

import { documentService, Document as DocumentType } from '@/services/document.service';
import { CategoryService } from "@/services/category.service";

const CategoryDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [categoryInfo, setCategoryInfo] = useState<any>(null);
  const [documents, setDocuments] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);

  // --- ÉTATS POUR LA PRÉVISUALISATION ---
  const [previewDoc, setPreviewDoc] = useState<DocumentType | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const getFileIcon = (filename: string) => {
    const ext = filename?.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf') return '/png/pdf.png';
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return '/png/image.png';
    if (['doc', 'docx'].includes(ext)) return '/png/word.png';
    if (['xls', 'xlsx', 'csv'].includes(ext)) return '/png/excel.png';
    return '/png/file.png';
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
  };

  const fetchData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [catRes, allDocs] = await Promise.all([
        CategoryService.getOne(id),
        documentService.getAll()
      ]);
      setCategoryInfo(catRes.data);
      const filteredDocs = allDocs.filter(doc => doc.category?.id === id);
      setDocuments(filteredDocs);
    } catch (err) {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Nettoyage de l'URL au démontage
    return () => { if (previewUrl) window.URL.revokeObjectURL(previewUrl); };
  }, [id]);

  /* ================= LOGIQUE PRÉVISUALISATION ================= */

  const handleOpenPreview = async (doc: DocumentType) => {
    setPreviewDoc(doc);
    setIsPreviewLoading(true);
    try {
      const blob = await documentService.downloadFile(doc.id);
      const url = window.URL.createObjectURL(blob);
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
    } catch (err) {
      toast.error("Impossible de charger l'aperçu");
      setPreviewDoc(null);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewDoc(null);
  };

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
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Erreur de téléchargement");
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse text-muted-foreground">Chargement...</div>;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate("/categories")} className="rounded-full">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className={`w-4 h-4 rounded-full ${categoryInfo?.color || 'bg-primary'}`} />
            {categoryInfo?.name}
          </h1>
          <p className="text-muted-foreground">{documents.length} document(s)</p>
        </div>
      </div>

      {/* Table des documents */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Document</TableHead>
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
                      <img src={getFileIcon(doc.originalName)} alt="" className="w-8 h-8 object-contain" />
                      <span className="truncate max-w-[300px]">{doc.originalName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{formatFileSize(doc.size)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : "--"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenPreview(doc)}>
                        <Eye className="w-4 h-4 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDownload(doc)}>
                        <Download className="w-4 h-4 text-primary" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-40 text-center text-muted-foreground">Aucun document.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* ================= MODAL DE PRÉVISUALISATION ================= */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
            {/* Barre de titre du modal */}
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <div className="flex items-center gap-3">
                <img src={getFileIcon(previewDoc.originalName)} className="w-6 h-6" alt="" />
                <h3 className="font-semibold text-slate-800 truncate max-w-md">{previewDoc.originalName}</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => handleDownload(previewDoc)}>
                  <Download className="w-4 h-4 mr-2" /> Télécharger
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full" onClick={closePreview}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Zone de contenu de l'aperçu */}
            <div className="flex-1 bg-slate-100 relative">
              {isPreviewLoading ? (
                <div className="h-full flex items-center justify-center bg-white">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                </div>
              ) : previewUrl ? (
                (() => {
                  const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                  if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
                    return (
                      <div className="h-full flex items-center justify-center p-6">
                        <img src={previewUrl} className="max-w-full max-h-full object-contain shadow-lg bg-white" alt="Aperçu" />
                      </div>
                    );
                  }
                  if (ext === 'pdf') {
                    return <iframe src={`${previewUrl}#toolbar=0`} className="w-full h-full border-none" />;
                  }
                  // Fallback pour les fichiers non supportés (Word/Excel)
                  return (
                    <div className="h-full flex flex-col items-center justify-center bg-white p-8 text-center">
                      <div className="bg-orange-50 p-6 rounded-full mb-4">
                        <AlertCircle className="w-12 h-12 text-orange-500" />
                      </div>
                      <h4 className="text-lg font-bold">Aperçu non disponible pour ce format</h4>
                      <p className="text-slate-500 mb-6">Le format .{ext} ne peut pas être lu directement dans le navigateur.</p>
                      <Button onClick={() => handleDownload(previewDoc)} className="bg-blue-600">Télécharger pour consulter</Button>
                    </div>
                  );
                })()
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryDetail;