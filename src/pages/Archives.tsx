import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { 
  Archive, 
  Search, 
  Calendar, 
  MoreVertical, 
  RefreshCcw, 
  Trash2, 
  Loader2, 
  X, 
  CheckCircle2, 
  AlertTriangle,
  ArrowLeft
} from 'lucide-react';

import { documentService, Document as DocumentType } from '@/services/document.service';
import { toast } from "sonner";
import { authService } from '@/services/authService';

export default function Archives() {
  const navigate = useNavigate();
  const isAdmin = authService.isAdmin();

  const [docs, setDocs] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);
  
  // États de filtrage et sélection
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  /* ======================= CHARGEMENT DES DONNÉES ======================= */
  const fetchArchives = async () => {
    try {
      setLoading(true);
      // Appel spécifique pour récupérer les archives
      const data = await documentService.findArchived(); 
      setDocs(data);
      setSelectedIds([]);
    } catch (error) {
      toast.error("Impossible de charger les archives");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArchives();
  }, []);

  /* ======================= FILTRAGE ======================= */
  const filteredDocs = useMemo(() => {
    return docs.filter(doc => {
      const matchesSearch = !searchQuery || 
        doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      // On filtre sur la date de création ou la date d'archivage si disponible
      const matchesDate = !dateFilter || (doc.createdAt && doc.createdAt.startsWith(dateFilter));

      return matchesSearch && matchesDate;
    });
  }, [docs, searchQuery, dateFilter]);

  /* ======================= ACTIONS ======================= */
  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  const toggleSelectAll = () => setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));

  // --- RESTAURER (DÉSARCHIVER) ---
  const handleRestore = async (id: string) => {
    try {
      await documentService.restoreArchive(id);
      toast.success("Document restauré avec succès");
      fetchArchives();
    } catch {
      toast.error("Erreur lors de la restauration");
    }
  };

  const handleBulkRestore = async () => {
    if (!confirm(`Restaurer ces ${selectedIds.length} documents vers la liste principale ?`)) return;
    try {
      await Promise.all(selectedIds.map(id => documentService.restoreArchive(id)));
      toast.success(`${selectedIds.length} documents restaurés`);
      fetchArchives();
    } catch {
      toast.error("Erreur lors de la restauration groupée");
    }
  };

  // --- SUPPRESSION DÉFINITIVE ---
  const handlePermanentDelete = async (ids: string[]) => {
    if (!isAdmin) return toast.error("Action réservée aux administrateurs");
    
    if (!confirm("ATTENTION : Cette action est irréversible.\nVoulez-vous vraiment supprimer définitivement ces fichiers ?")) return;

    try {
      await Promise.all(ids.map(id => documentService.permanentDelete(id)));
      toast.success("Documents supprimés définitivement");
      fetchArchives();
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  /* ======================= UTILITAIRES ======================= */
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
  };

  const getFileIcon = (fileName?: string) => {
    const ext = fileName?.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf') return '/png/pdf.png';
    if (['jpg','jpeg','png','webp'].includes(ext)) return '/png/image.png';
    if (['doc','docx'].includes(ext)) return '/png/word.png';
    if (['xls','xlsx'].includes(ext)) return '/png/excel.png';
    return '/png/file.png';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-50px)] overflow-hidden p-4 space-y-3 bg-slate-50/30">
      
      {/* 1. HEADER */}
      <div className="shrink-0 flex items-center justify-between pb-2">
        <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/documents')} className="rounded-full hover:bg-slate-200">
                <ArrowLeft className="w-5 h-5 text-slate-600" />
            </Button>
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                    <Archive className="w-6 h-6 text-orange-600" /> 
                    Archives
                </h1>
                <p className="text-sm text-slate-500 mt-1">Consultez ou restaurez vos documents archivés.</p>
            </div>
        </div>
      </div>

      {/* 2. BARRE D'OUTILS */}
      <Card className="shrink-0 shadow-sm border-orange-100 bg-orange-50/30">
        <CardContent className="p-3">
          <div className="flex flex-col md:flex-row gap-3 justify-between items-center">
            
            {/* Filtres Gauche */}
            <div className="flex items-center gap-2 w-full md:w-auto flex-1">
                <div className="relative flex-1 md:max-w-[300px]">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input 
                        className="pl-9 h-9 bg-white border-orange-200 focus:ring-orange-500" 
                        placeholder="Rechercher dans les archives..." 
                        value={searchQuery} 
                        onChange={(e) => setSearchQuery(e.target.value)} 
                    />
                </div>
                <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <Input 
                        type="date" 
                        className="pl-9 h-9 bg-white border-orange-200 w-[150px]" 
                        value={dateFilter} 
                        onChange={(e) => setDateFilter(e.target.value)} 
                    />
                </div>
                {(searchQuery || dateFilter) && (
                    <Button variant="ghost" size="icon" onClick={() => { setSearchQuery(''); setDateFilter(''); }} className="h-9 w-9 text-slate-500">
                        <X className="w-4 h-4" />
                    </Button>
                )}
            </div>

            {/* Actions Droite */}
            <div className="flex items-center gap-2">
                {selectedIds.length > 0 && (
                    <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-md border border-orange-200 shadow-sm animate-in fade-in zoom-in-95">
                        <span className="text-xs font-bold text-slate-600 px-2 border-r border-slate-200 mr-1">{selectedIds.length}</span>
                        
                        <Button variant="ghost" size="sm" className="h-7 text-green-700 hover:bg-green-50 hover:text-green-800" onClick={handleBulkRestore}>
                            <RefreshCcw className="w-3.5 h-3.5 mr-1" /> Restaurer
                        </Button>
                        
                        {isAdmin && (
                            <Button variant="ghost" size="sm" className="h-7 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => handlePermanentDelete(selectedIds)}>
                                <Trash2 className="w-3.5 h-3.5 mr-1" /> Suppr. déf.
                            </Button>
                        )}

                        <div className="w-[1px] h-4 bg-slate-200 mx-1" />
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setSelectedIds([])}><X className="w-4 h-4" /></Button>
                    </div>
                )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. TABLEAU */}
      <div className="flex-1 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col min-h-0">
        
        {/* BANNIÈRE D'INFO */}
        <div className="bg-orange-50 border-b border-orange-100 px-4 py-2 flex items-center gap-2 text-orange-800 text-xs font-medium shrink-0">
            <AlertTriangle className="w-3.5 h-3.5" />
            Les documents ici ne sont pas visibles dans la liste principale. Restaurez-les pour les modifier.
        </div>

        <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-20 bg-slate-50 shadow-[0_1px_0_rgba(0,0,0,0.05)]">
              <tr>
                <th className="p-4 w-12 border-b">
                  <Checkbox 
                    checked={filteredDocs.length > 0 && selectedIds.length === filteredDocs.length}
                    onCheckedChange={toggleSelectAll}
                  />
                </th>
                <th className="p-4 text-left font-semibold text-slate-600 border-b">Document</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Catégorie</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Taille</th>
                <th className="p-4 text-center font-semibold text-slate-600 border-b">Date d'archivage</th>
                <th className="p-4 text-right border-b pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-orange-600 w-8 h-8" /></td></tr>
              ) : filteredDocs.length ? (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className={`group hover:bg-slate-50/80 transition-colors ${selectedIds.includes(doc.id) ? 'bg-orange-50/50' : ''}`}>
                    <td className="p-4 text-center">
                      <Checkbox 
                        checked={selectedIds.includes(doc.id)}
                        onCheckedChange={() => toggleSelect(doc.id)}
                      />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img src={getFileIcon(doc.originalName)} className="w-8 h-8 object-contain opacity-70 grayscale-[0.3]" alt="icon" />
                        <div className="flex flex-col min-w-0">
                            <span className="font-medium text-slate-700 truncate max-w-[250px]">{doc.originalName}</span>
                            <span className="text-[11px] text-slate-400">Ajouté le {new Date(doc.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <Badge variant="outline" className="font-normal text-slate-500 bg-white border-slate-200">{doc.category?.name || "Sans"}</Badge>
                    </td>
                    <td className="p-4 text-center text-slate-500 font-mono text-xs">{formatFileSize(doc.size)}</td>
                    <td className="p-4 text-center text-slate-500 text-xs">
                        {/* Si tu as un champ archivedAt dans ton backend, utilise-le ici, sinon createdAt ou updatedAt */}
                        {doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-right pr-6">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => handleRestore(doc.id)} className="text-green-600 focus:text-green-700 focus:bg-green-50">
                            <RefreshCcw className="w-4 h-4 mr-2" /> Restaurer
                          </DropdownMenuItem>
                          {isAdmin && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handlePermanentDelete([doc.id])} className="text-red-600 focus:text-red-700 focus:bg-red-50">
                                    <Trash2 className="w-4 h-4 mr-2" /> Supprimer définitivement
                                </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                    <td colSpan={6} className="py-32 text-center">
                        <div className="flex flex-col items-center text-slate-400 gap-2">
                            <Archive className="w-12 h-12 opacity-10" />
                            <p className="text-lg font-medium text-slate-500">Aucune archive</p>
                            <p className="text-xs">Les documents archivés apparaîtront ici.</p>
                        </div>
                    </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* FOOTER FIXE */}
        <div className="px-6 py-3 bg-slate-50 border-t text-xs text-slate-500 flex justify-between items-center shrink-0">
          <span>Total: <strong>{docs.length}</strong> archives</span>
          {selectedIds.length > 0 && (
            <span className="text-orange-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {selectedIds.length} sélectionnés
            </span>
          )}
        </div>
      </div>
    </div>
  );
}