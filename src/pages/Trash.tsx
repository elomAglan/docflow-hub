import { useState, useEffect } from 'react';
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
import { 
  LayoutGrid, Table2, Trash2, RotateCcw,
  MoreVertical, AlertTriangle, X
} from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { documentService, Document as DocumentType } from '@/services/document.service';
import { toast } from "sonner";

export default function Trash() {
  const { viewMode, setViewMode } = useDocumentStore();
  const [trashDocuments, setTrashDocuments] = useState<DocumentType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  /* --- État pour la Modale de Confirmation --- */
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    actionLabel: string;
    variant: 'default' | 'destructive';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    actionLabel: '',
    variant: 'default',
    onConfirm: () => {},
  });

  const fetchTrash = async () => {
    try {
      setLoading(true);
      const docs = await documentService.findTrash();
      setTrashDocuments(docs);
    } catch (err) {
      toast.error("Erreur lors du chargement de la corbeille");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTrash(); }, []);

  const filteredDocs = trashDocuments.filter(doc =>
    doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    setSelectedIds(selectedIds.length === filteredDocs.length ? [] : filteredDocs.map(doc => doc.id));
  };

  /* --- Handlers avec Modale --- */
  const triggerConfirm = (config: Partial<typeof confirmConfig>) => {
    setConfirmConfig(prev => ({ ...prev, ...config, isOpen: true }));
  };

  const handleRestore = (ids: string[]) => {
    triggerConfirm({
      title: "Restaurer les éléments ?",
      description: `Voulez-vous restaurer ${ids.length} document(s) ? Ils retourneront dans votre bibliothèque principale.`,
      actionLabel: "Restaurer",
      variant: "default",
      onConfirm: async () => {
        try {
          await Promise.all(ids.map(id => documentService.restore(id)));
          setTrashDocuments(prev => prev.filter(doc => !ids.includes(doc.id)));
          setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
          toast.success("Restauration réussie");
        } catch { toast.error("Erreur lors de la restauration"); }
      }
    });
  };

  const handlePermanentDelete = (ids: string[]) => {
    triggerConfirm({
      title: "Suppression irréversible",
      description: `Attention : Vous allez supprimer définitivement ${ids.length} élément(s). Cette action ne peut pas être annulée.`,
      actionLabel: "Supprimer à jamais",
      variant: "destructive",
      onConfirm: async () => {
        try {
          await Promise.all(ids.map(id => documentService.permanentDelete(id)));
          setTrashDocuments(prev => prev.filter(doc => !ids.includes(doc.id)));
          setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
          toast.success("Éléments supprimés définitivement");
        } catch { toast.error("Erreur lors de la suppression"); }
      }
    });
  };

  const getPreviewUrl = (doc: DocumentType) => {
    const extension = doc.originalName?.split('.').pop()?.toLowerCase() || '';
    if (extension === 'pdf') return '/png/pdf.png';
    if (['jpg', 'jpeg', 'png'].includes(extension)) return '/png/image.png';
    return '/png/file.png';
  };

  const ActionMenu = ({ doc }: { doc: DocumentType }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleRestore([doc.id])}>
          <RotateCcw className="mr-2 h-4 w-4 text-blue-500" /> Restaurer
        </DropdownMenuItem>
        <DropdownMenuItem className="text-destructive" onClick={() => handlePermanentDelete([doc.id])}>
          <Trash2 className="mr-2 h-4 w-4" /> Supprimer définitivement
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="h-full flex flex-col space-y-3 overflow-hidden p-6">
      <div className="flex-shrink-0">
        <PageHeader title="Corbeille" description="Documents supprimés (restauration possible)" />
      </div>

      {/* Barre d'actions */}
      <Card className="flex-shrink-0 shadow-sm border-orange-200 bg-orange-50/30">
        <CardContent className="p-2 px-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {selectedIds.length > 0 ? (
              <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-md border shadow-sm animate-in fade-in zoom-in-95">
                <span className="text-sm font-bold text-orange-700">{selectedIds.length} sélectionné(s)</span>
                <div className="h-4 w-[1px] bg-orange-200 mx-1" />
                <Button variant="ghost" size="sm" className="h-8 text-blue-600" onClick={() => handleRestore(selectedIds)}>
                  <RotateCcw className="w-4 h-4 mr-1" /> Restaurer
                </Button>
                <Button variant="ghost" size="sm" className="h-8 text-destructive" onClick={() => handlePermanentDelete(selectedIds)}>
                  <Trash2 className="w-4 h-4 mr-1" /> Supprimer
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setSelectedIds([])}><X className="w-4 h-4" /></Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-orange-600 text-sm italic">
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">Zone de transit avant suppression définitive.</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Input className="max-w-xs h-9 bg-white" placeholder="Rechercher..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            <div className="flex bg-muted/50 p-1 rounded-md border">
              <Button variant={viewMode === 'table' ? 'secondary' : 'ghost'} size="sm" className="h-7 w-8 p-0" onClick={() => setViewMode('table')}><Table2 className="w-4 h-4" /></Button>
              <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" className="h-7 w-8 p-0" onClick={() => setViewMode('grid')}><LayoutGrid className="w-4 h-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Liste des documents */}
      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-20 animate-pulse text-muted-foreground">Chargement de la corbeille...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 opacity-30">
            <Trash2 className="w-16 h-16 mb-4" />
            <p className="text-lg font-medium">La corbeille est vide</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 pb-4">
            {filteredDocs.map((doc) => (
              <Card key={doc.id} className={`group transition-all flex flex-col overflow-hidden border-dashed ${selectedIds.includes(doc.id) ? 'ring-2 ring-orange-500 border-solid bg-orange-50/20' : 'grayscale hover:grayscale-0'}`}>
                <div className="aspect-square bg-muted/10 flex items-center justify-center p-8 relative">
                  <div className="absolute top-2 left-2 z-10">
                    <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                  </div>
                  <img src={getPreviewUrl(doc)} alt="" className="w-16 h-16 object-contain opacity-60" />
                  <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ActionMenu doc={doc} />
                  </div>
                </div>
                <CardContent className="p-3 border-t bg-muted/5">
                  <h3 className="text-sm font-medium truncate italic text-muted-foreground">{doc.originalName}</h3>
                  <p className="text-[10px] mt-2">Supprimé le : {new Date(doc.createdAt).toLocaleDateString()}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-md border border-muted shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-muted/50 text-[11px] text-muted-foreground uppercase border-b">
                <tr>
                  <th className="p-3 w-10 text-center">
                    <Checkbox checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} onCheckedChange={toggleSelectAll} />
                  </th>
                  <th className="p-3 font-medium">Document</th>
                  <th className="p-3 font-medium text-center">Type</th>
                  <th className="p-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className={`hover:bg-muted/20 transition-colors italic ${selectedIds.includes(doc.id) ? 'bg-orange-50/50' : ''}`}>
                    <td className="p-3 text-center">
                      <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img src={getPreviewUrl(doc)} className="w-7 h-7 object-contain opacity-50" alt="" />
                        <span className="text-sm text-muted-foreground truncate max-w-xs">{doc.originalName}</span>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground text-center uppercase">{doc.type}</td>
                    <td className="p-3 text-right"><ActionMenu doc={doc} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODALE DE CONFIRMATION UNIQUE */}
      <AlertDialog 
        open={confirmConfig.isOpen} 
        onOpenChange={(open) => setConfirmConfig(p => ({ ...p, isOpen: open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {confirmConfig.variant === 'destructive' && <AlertTriangle className="w-5 h-5 text-red-500" />}
              {confirmConfig.title}
            </AlertDialogTitle>
            <AlertDialogDescription>{confirmConfig.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmConfig.onConfirm}
              className={confirmConfig.variant === 'destructive' ? "bg-red-600 hover:bg-red-700" : "bg-orange-600 hover:bg-orange-700"}
            >
              {confirmConfig.actionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}