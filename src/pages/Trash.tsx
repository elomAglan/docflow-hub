import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox'; // Assure-toi d'avoir ce composant
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  LayoutGrid, Table2, Trash2, RotateCcw,
  MoreVertical, AlertTriangle, CheckSquare, Square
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

  const fetchTrash = async () => {
    try {
      setLoading(true);
      const docs = await documentService.findTrash();
      setTrashDocuments(docs);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors du chargement de la corbeille");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
  }, []);

  // 🔹 Filtrage
  const filteredDocs = trashDocuments.filter(doc =>
    doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 🔹 Gestion de la sélection
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredDocs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredDocs.map(doc => doc.id));
    }
  };

  // 🔹 Action : Restaurer (Simple et Groupée)
  const handleRestore = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => documentService.restore(id)));
      setTrashDocuments(prev => prev.filter(doc => !ids.includes(doc.id)));
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
      toast.success(`${ids.length} document(s) restauré(s)`);
    } catch (err) {
      toast.error("Erreur lors de la restauration");
    }
  };

  // 🔹 Action : Suppression définitive (Simple et Groupée)
  const handlePermanentDelete = async (ids: string[]) => {
    if (!confirm(`Attention : Cette action est irréversible. Supprimer définitivement ${ids.length} élément(s) ?`)) return;
    try {
      await Promise.all(ids.map(id => documentService.permanentDelete(id)));
      setTrashDocuments(prev => prev.filter(doc => !ids.includes(doc.id)));
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
      toast.success("Suppression réussie");
    } catch (err) {
      toast.error("Erreur lors de la suppression");
    }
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
        <DropdownMenuItem 
            className="text-destructive" 
            onClick={() => handlePermanentDelete([doc.id])}
        >
            <Trash2 className="mr-2 h-4 w-4" /> Supprimer définitivement
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="h-full flex flex-col space-y-3 overflow-hidden p-6">
      <div className="flex-shrink-0">
        <PageHeader
          title="Corbeille"
          description="Documents supprimés (restauration possible)"
        />
      </div>

      {/* Barre d'actions et de recherche */}
      <Card className="flex-shrink-0 shadow-sm border-orange-200 bg-orange-50/30">
        <CardContent className="p-2 px-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {selectedIds.length > 0 ? (
              <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-md border shadow-sm">
                <span className="text-sm font-medium text-orange-700">{selectedIds.length} sélectionné(s)</span>
                <div className="h-4 w-[1px] bg-orange-200 mx-1" />
                <Button variant="ghost" size="sm" className="h-8 text-blue-600" onClick={() => handleRestore(selectedIds)}>
                  <RotateCcw className="w-4 h-4 mr-1" /> Restaurer
                </Button>
                <Button variant="ghost" size="sm" className="h-8 text-destructive" onClick={() => handlePermanentDelete(selectedIds)}>
                  <Trash2 className="w-4 h-4 mr-1" /> Supprimer
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-orange-600 text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">Les fichiers sont conservés ici avant suppression définitive.</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
              <Input
                className="max-w-xs h-9 bg-white"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="flex bg-muted/50 p-1 rounded-md">
                <Button 
                  variant={viewMode === 'table' ? 'secondary' : 'ghost'} 
                  size="sm" className="h-7 w-8 p-0" onClick={() => setViewMode('table')}
                >
                  <Table2 className="w-4 h-4" />
                </Button>
                <Button 
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'} 
                  size="sm" className="h-7 w-8 p-0" onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="w-4 h-4" />
                </Button>
              </div>
          </div>
        </CardContent>
      </Card>

      {/* Zone de liste avec Scroll interne */}
      <div className="flex-1 overflow-y-auto min-h-0 pr-1 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-10">Chargement...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 opacity-40">
            <Trash2 className="w-16 h-16 mb-4" />
            <p>La corbeille est vide</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 pb-4">
            {filteredDocs.map((doc) => (
              <Card key={doc.id} className={`group transition-all flex flex-col overflow-hidden border-dashed ${selectedIds.includes(doc.id) ? 'ring-2 ring-orange-500 border-solid' : 'grayscale hover:grayscale-0'}`}>
                <div className="aspect-square bg-muted/20 flex items-center justify-center p-8 relative">
                  <div className="absolute top-2 left-2 z-10">
                    <Checkbox 
                      checked={selectedIds.includes(doc.id)} 
                      onCheckedChange={() => toggleSelect(doc.id)} 
                    />
                  </div>
                  <img src={getPreviewUrl(doc)} alt="" className="w-16 h-16 object-contain opacity-60" />
                  <div className="absolute top-1 right-1">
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
                  <th className="p-3 w-10">
                    <Checkbox 
                      checked={selectedIds.length === filteredDocs.length && filteredDocs.length > 0} 
                      onCheckedChange={toggleSelectAll}
                    />
                  </th>
                  <th className="p-3 font-medium">Document</th>
                  <th className="p-3 font-medium">Type</th>
                  <th className="p-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className={`hover:bg-muted/30 transition-colors italic ${selectedIds.includes(doc.id) ? 'bg-orange-50/50' : ''}`}>
                    <td className="p-3">
                      <Checkbox 
                        checked={selectedIds.includes(doc.id)} 
                        onCheckedChange={() => toggleSelect(doc.id)} 
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img src={getPreviewUrl(doc)} className="w-7 h-7 object-contain opacity-50" alt="" />
                        <span className="text-sm text-muted-foreground">{doc.originalName}</span>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{doc.type}</td>
                    <td className="p-3 text-right">
                      <ActionMenu doc={doc} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}