import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { 
  Archive, Search, Calendar, MoreVertical, RefreshCcw, 
  Trash2, Loader2, X, AlertTriangle, ArrowLeft, ArrowUpDown 
} from 'lucide-react';

import { documentService, Document as DocumentType } from '@/services/document.service';
import { toast } from "sonner";
import { authService } from '@/services/authService';

/* --- Helpers --- */
const formatFileSize = (bytes?: number) => {
  if (!bytes) return '0 B';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
};

const FileIcon = ({ fileName }: { fileName?: string }) => {
  const ext = fileName?.split('.').pop()?.toLowerCase() || '';
  let src = 'https://cdn-icons-png.flaticon.com/512/337/337932.png';
  if (ext === 'pdf') src = 'https://cdn-icons-png.flaticon.com/512/337/337946.png';
  if (['jpg', 'jpeg', 'png'].includes(ext)) src = 'https://cdn-icons-png.flaticon.com/512/337/337948.png';
  
  return (
    <div className="relative shrink-0">
      <img src={src} className="w-8 h-8 object-contain opacity-70 grayscale" alt="file-type" />
      <div className="absolute -bottom-1 -right-1 bg-orange-100 rounded-full p-0.5 shadow-sm border border-white">
        <Archive className="w-2.5 h-2.5 text-orange-600" />
      </div>
    </div>
  );
};

export default function Archives() {
  const navigate = useNavigate();
  const isAdmin = authService.isAdmin();

  /* --- États --- */
  const [docs, setDocs] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  /* --- État pour la Modale de Confirmation --- */
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    variant: 'default' | 'destructive';
    actionText: string;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
    variant: 'default',
    actionText: 'Confirmer'
  });

  const fetchArchives = useCallback(async () => {
    try {
      setLoading(true);
      const data = await documentService.findArchived();
      setDocs(data);
      setSelectedIds([]);
    } catch {
      toast.error("Échec du chargement des archives");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchArchives(); }, [fetchArchives]);

  const filteredDocs = useMemo(() => {
    return docs
      .filter(doc => {
        const matchesSearch = !searchQuery || 
          doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
        const docDate = doc.updatedAt ? doc.updatedAt.split('T')[0] : "";
        return matchesSearch && (!dateFilter || docDate === dateFilter);
      })
      .sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.createdAt).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
  }, [docs, searchQuery, dateFilter, sortOrder]);

  /* --- Handlers de Modale --- */
  const openConfirm = (config: Omit<typeof confirmModal, 'open'>) => {
    setConfirmModal({ ...config, open: true });
  };

  const onRestore = (ids: string[]) => {
    openConfirm({
      title: "Restaurer les documents ?",
      description: `Vous allez restaurer ${ids.length} document(s). Ils apparaîtront à nouveau dans votre liste principale.`,
      actionText: "Restaurer",
      variant: "default",
      onConfirm: async () => {
        try {
          await Promise.all(ids.map(id => documentService.restoreArchive(id)));
          toast.success("Restauration réussie");
          fetchArchives();
        } catch { toast.error("Erreur lors de la restauration"); }
      }
    });
  };

  const onDelete = (ids: string[]) => {
    if (!isAdmin) return;
    openConfirm({
      title: "Suppression définitive",
      description: "Attention, cette action est irréversible. Les fichiers seront définitivement effacés de l'espace de stockage.",
      actionText: "Supprimer définitivement",
      variant: "destructive",
      onConfirm: async () => {
        try {
          await Promise.all(ids.map(id => documentService.permanentDelete(id)));
          toast.success("Documents supprimés");
          fetchArchives();
        } catch { toast.error("Erreur lors de la suppression"); }
      }
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-60px)] overflow-hidden p-6 space-y-4 bg-slate-50/50">
      
      {/* HEADER */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate('/documents')} className="rounded-full bg-white shadow-sm">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Button>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
              <Archive className="w-6 h-6 text-orange-600" /> Coffre-fort des Archives
            </h1>
          </div>
        </div>
      </div>

      {/* TOOLBAR */}
      <Card className="shadow-sm border-orange-100 bg-white/80 shrink-0">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input className="pl-9" placeholder="Rechercher..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <Input type="date" className="w-44 cursor-pointer" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            <Button variant="outline" size="icon" onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}>
              <ArrowUpDown className={`w-4 h-4 ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 bg-orange-50 p-1 rounded-lg border border-orange-200">
                <span className="text-xs font-bold text-orange-700 px-2">{selectedIds.length} sélectionné(s)</span>
                <Button size="sm" variant="ghost" className="text-green-700" onClick={() => onRestore(selectedIds)}>
                  <RefreshCcw className="w-3.5 h-3.5 mr-1" /> Restaurer
                </Button>
                {isAdmin && (
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => onDelete(selectedIds)}>
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Supprimer
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setSelectedIds([])}><X className="w-4 h-4" /></Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* TABLE */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="bg-slate-50 border-b px-6 py-2 flex justify-between items-center text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-orange-500" /> Zone d'archivage sécurisée
          </div>
          <span>{filteredDocs.length} fichiers</span>
        </div>

        <div className="overflow-auto flex-1">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 z-10 border-b">
              <tr className="text-slate-500">
                <th className="p-4 w-12"><Checkbox checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} onCheckedChange={() => setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id))} /></th>
                <th className="p-4 text-left">Nom</th>
                <th className="p-4 text-center">Catégorie</th>
                <th className="p-4 text-center">Taille</th>
                <th className="p-4 text-center">Archivé le</th>
                <th className="p-4 text-right pr-8">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-24 text-center"><Loader2 className="animate-spin mx-auto w-10 h-10 text-orange-500" /></td></tr>
              ) : filteredDocs.length > 0 ? (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className={`group hover:bg-slate-50 ${selectedIds.includes(doc.id) ? 'bg-orange-50/40' : ''}`}>
                    <td className="p-4 text-center">
                      <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => setSelectedIds(prev => prev.includes(doc.id) ? prev.filter(i => i !== doc.id) : [...prev, doc.id])} />
                    </td>
                    <td className="p-4 font-medium flex items-center gap-3">
                      <FileIcon fileName={doc.originalName} />
                      <span className="truncate max-w-[250px]">{doc.originalName}</span>
                    </td>
                    <td className="p-4 text-center"><Badge variant="secondary">{doc.category?.name || "N/A"}</Badge></td>
                    <td className="p-4 text-center text-slate-500 font-mono text-xs">{formatFileSize(doc.size)}</td>
                    <td className="p-4 text-center text-slate-500">{new Date(doc.updatedAt || "").toLocaleDateString()}</td>
                    <td className="p-4 text-right pr-8">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button size="icon" variant="ghost"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onRestore([doc.id])} className="text-green-600"><RefreshCcw className="w-4 h-4 mr-2" /> Restaurer</DropdownMenuItem>
                          {isAdmin && (
                            <><DropdownMenuSeparator /><DropdownMenuItem onClick={() => onDelete([doc.id])} className="text-red-600"><Trash2 className="w-4 h-4 mr-2" /> Supprimer définitivement</DropdownMenuItem></>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="py-32 text-center text-slate-400">Aucun document archivé</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODALE DE CONFIRMATION (AlertDialog) */}
      <AlertDialog open={confirmModal.open} onOpenChange={(val) => setConfirmModal(p => ({ ...p, open: val }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {confirmModal.variant === 'destructive' ? <AlertTriangle className="text-red-600 w-5 h-5" /> : <RefreshCcw className="text-green-600 w-5 h-5" />}
              {confirmModal.title}
            </AlertDialogTitle>
            <AlertDialogDescription>{confirmModal.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmModal.onConfirm}
              className={confirmModal.variant === 'destructive' ? "bg-red-600 hover:bg-red-700" : "bg-orange-600 hover:bg-orange-700"}
            >
              {confirmModal.actionText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}