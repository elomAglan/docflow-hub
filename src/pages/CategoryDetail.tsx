import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, Download, Eye, X, Loader2, AlertCircle, 
  FileText, Calendar, Database, HardDrive 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { documentService, Document as DocumentType } from '@/services/document.service';
import { CategoryService } from "@/services/category.service";
import { Badge } from "@/components/ui/badge";

const CategoryDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [categoryInfo, setCategoryInfo] = useState<any>(null);
  const [documents, setDocuments] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);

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
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    return () => { if (previewUrl) window.URL.revokeObjectURL(previewUrl); };
  }, [id]);

  const handleOpenPreview = async (doc: DocumentType) => {
    setPreviewDoc(doc);
    setIsPreviewLoading(true);
    try {
      const blob = await documentService.downloadFile(doc.id);
      const url = window.URL.createObjectURL(blob);
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
    } catch (err) {
      toast.error("Aperçu indisponible");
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
      toast.error("Échec du téléchargement");
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <Loader2 className="w-10 h-10 animate-spin text-slate-900" />
      <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Chargement du dossier...</p>
    </div>
  );

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header Stylisé */}
      <div className="flex flex-col gap-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => navigate("/categories")} 
          className="w-fit hover:bg-slate-100 rounded-xl px-4 text-slate-500 font-bold uppercase text-[10px] tracking-widest"
        >
          <ArrowLeft className="w-3 h-3 mr-2" /> Retour aux dossiers
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            {/* Barre de couleur dynamique (Gris/Cendre si choisi) */}
            <div className={cn("w-2 h-16 rounded-full", categoryInfo?.color || "bg-slate-200")} />
            
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase leading-none">
                {categoryInfo?.name}
              </h1>
              <div className="flex items-center gap-4 mt-2">
                <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none rounded-lg px-2 py-0.5 text-[10px] font-bold">
                  <Database className="w-3 h-3 mr-1" /> {documents.length} FICHIERS
                </Badge>
                <p className="text-slate-400 text-sm font-medium">{categoryInfo?.description}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm">
            <div className="px-4 text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Taille totale</p>
              <p className="text-lg font-black text-slate-900 tracking-tighter">
                {formatFileSize(documents.reduce((acc, doc) => acc + (doc.size || 0), 0))}
              </p>
            </div>
            <div className="h-10 w-px bg-slate-100 mx-2" />
            <Button size="icon" className="bg-slate-900 hover:bg-black rounded-xl w-10 h-10">
               <Download className="w-4 h-4 text-white" />
            </Button>
          </div>
        </div>
      </div>

      {/* Liste des Documents */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow className="border-slate-100 hover:bg-transparent">
              <TableHead className="font-bold text-slate-400 uppercase text-[10px] py-6 px-8">Document</TableHead>
              <TableHead className="font-bold text-slate-400 uppercase text-[10px]">Taille</TableHead>
              <TableHead className="font-bold text-slate-400 uppercase text-[10px]">Date d'ajout</TableHead>
              <TableHead className="text-right font-bold text-slate-400 uppercase text-[10px] px-8">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.length > 0 ? (
              documents.map((doc) => (
                <TableRow key={doc.id} className="group border-slate-50 hover:bg-slate-50/50 transition-all">
                  <TableCell className="py-5 px-8">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img src={getFileIcon(doc.originalName)} alt="" className="w-10 h-10 object-contain drop-shadow-sm group-hover:scale-110 transition-transform" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 text-sm truncate max-w-[250px] lg:max-w-md uppercase tracking-tight">
                          {doc.originalName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold">DOCUMENT NUMÉRISÉ</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center text-slate-500 gap-1.5 font-medium text-xs">
                      <HardDrive className="w-3 h-3" /> {formatFileSize(doc.size)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center text-slate-500 gap-1.5 font-medium text-xs">
                      <Calendar className="w-3 h-3" /> {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : "--"}
                    </div>
                  </TableCell>
                  <TableCell className="text-right px-8">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleOpenPreview(doc)}
                        className="rounded-xl hover:bg-white hover:shadow-md text-slate-600 font-bold text-[10px] uppercase"
                      >
                        <Eye className="w-3.5 h-3.5 mr-2" /> Aperçu
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleDownload(doc)}
                        className="rounded-xl hover:bg-slate-900 hover:text-white transition-colors h-8 w-8"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-60 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="bg-slate-50 p-6 rounded-full">
                       <FileText className="w-10 h-10 text-slate-200" />
                    </div>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Ce dossier ne contient aucun document</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Preview Modal (Style Apple-like) */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-md flex items-center justify-center z-[100] p-4 md:p-10 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-6xl h-full flex flex-col overflow-hidden border border-white/20">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-white">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-slate-50 rounded-2xl">
                   <img src={getFileIcon(previewDoc.originalName)} className="w-6 h-6" alt="" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 uppercase tracking-tighter leading-none">{previewDoc.originalName}</h3>
                  <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Mode prévisualisation</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button className="bg-slate-900 hover:bg-black text-white rounded-xl px-6 font-bold uppercase text-xs shadow-lg" onClick={() => handleDownload(previewDoc)}>
                  <Download className="w-3.5 h-3.5 mr-2" /> Télécharger
                </Button>
                <button 
                  onClick={closePreview}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
            </div>

            {/* Content View */}
            <div className="flex-1 bg-slate-50/50 relative overflow-hidden">
              {isPreviewLoading ? (
                <div className="h-full flex flex-col items-center justify-center gap-4">
                  <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Chargement du flux...</p>
                </div>
              ) : previewUrl ? (
                (() => {
                  const ext = previewDoc.originalName?.split('.').pop()?.toLowerCase() || '';
                  if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
                    return (
                      <div className="h-full flex items-center justify-center p-8">
                        <img src={previewUrl} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl bg-white" alt="Aperçu" />
                      </div>
                    );
                  }
                  if (ext === 'pdf') {
                    return <iframe src={`${previewUrl}#toolbar=0`} className="w-full h-full border-none" title="PDF Preview" />;
                  }
                  return (
                    <div className="h-full flex flex-col items-center justify-center text-center p-10">
                      <div className="bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100 max-w-md">
                        <AlertCircle className="w-16 h-16 text-slate-200 mx-auto mb-6" />
                        <h4 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Format non supporté</h4>
                        <p className="text-slate-500 text-sm mt-2 mb-8 font-medium">L'aperçu direct n'est pas possible pour les fichiers .{ext}.</p>
                        <Button onClick={() => handleDownload(previewDoc)} className="w-full bg-slate-900 hover:bg-black rounded-2xl h-12">
                          Télécharger pour voir
                        </Button>
                      </div>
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