import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Search as SearchIcon, FileText, Filter, X, Calendar } from 'lucide-react';
import { documentService, Document as DocumentType } from '@/services/document.service';

type Filters = {
  type: string[];
  owner: string[];
  dateFrom: string;
  dateTo: string;
  tags: string[];
  status: string[];
};

export default function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [allDocuments, setAllDocuments] = useState<DocumentType[]>([]);
  const [filters, setFilters] = useState<Filters>({
    type: [],
    owner: [],
    dateFrom: '',
    dateTo: '',
    tags: [],
    status: [],
  });

  // 🔹 Récupération des documents depuis le backend
  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const docs = await documentService.getAll();
        setAllDocuments(docs);
      } catch (err) {
        console.error('Erreur lors de la récupération des documents', err);
      }
    };
    fetchDocuments();
  }, []);

  // Extraction des valeurs uniques pour les filtres
  const documentTypes = [...new Set(allDocuments.map((doc) => doc.type))];
  const owners = [...new Set(allDocuments.map((doc) => doc.owner.name))];
  const allTags = [...new Set(allDocuments.flatMap((doc) => doc.tags))];
  const statuses = ['active', 'archived', 'draft'];

  // Fonction de filtrage
  const results = allDocuments.filter((doc) => {
    const matchesQuery =
      !query.trim() ||
      doc.title.toLowerCase().includes(query.toLowerCase()) ||
      doc.description?.toLowerCase().includes(query.toLowerCase()) ||
      doc.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()));

    const matchesType = filters.type.length === 0 || filters.type.includes(doc.type);
    const matchesOwner = filters.owner.length === 0 || filters.owner.includes(doc.owner.name);
    const docDate = new Date(doc.createdAt);
    const matchesDateFrom = !filters.dateFrom || docDate >= new Date(filters.dateFrom);
    const matchesDateTo = !filters.dateTo || docDate <= new Date(filters.dateTo);
    const matchesTags = filters.tags.length === 0 || filters.tags.some((tag) => doc.tags.includes(tag));
    const matchesStatus = filters.status.length === 0 || filters.status.includes(doc.status);

    return matchesQuery && matchesType && matchesOwner && matchesDateFrom && matchesDateTo && matchesTags && matchesStatus;
  });

  const handleSearch = () => setHasSearched(true);
  const handleResetFilters = () => setFilters({ type: [], owner: [], dateFrom: '', dateTo: '', tags: [], status: [] });
  const handleApplyFilters = () => { setShowFilters(false); setHasSearched(true); };

  const toggleFilter = (category: keyof Filters, value: string) => {
    setFilters(prev => {
      const current = prev[category] as string[];
      const updated = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
      return { ...prev, [category]: updated };
    });
  };

  const activeFiltersCount =
    filters.type.length + filters.owner.length + filters.tags.length + filters.status.length + (filters.dateFrom ? 1 : 0) + (filters.dateTo ? 1 : 0);

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? <mark key={i} className="bg-warning/30 text-foreground px-0.5 rounded">{part}</mark> : part
    );
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Recherche Avancée" description="Recherchez parmi tous vos documents avec des résultats instantanés" />

      {/* Search Bar */}
      <Card className="shadow-card">
        <CardContent className="p-6 flex gap-4 items-center">
          <div className="flex-1 relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Rechercher des documents, tags, contenu..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
              className="pl-10 h-12 text-base"
            />
          </div>
          <Button onClick={handleSearch} size="lg" className="gap-2"><SearchIcon className="w-4 h-4" /> Rechercher</Button>
          <Button variant="outline" size="lg" className="gap-2" onClick={() => setShowFilters(true)}>
            <Filter className="w-4 h-4" /> Filtres {activeFiltersCount > 0 && `(${activeFiltersCount})`}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {hasSearched ? (
        results.length > 0 ? (
          <div className="space-y-4">
            {results.map((doc) => (
              <Card key={doc.id} className="shadow-card hover:shadow-card-hover transition-shadow cursor-pointer" onClick={() => navigate(`/documents/${doc.id}`)}>
                <CardContent className="p-6 flex gap-4">
                  <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    <img src={doc.previewUrl} alt={doc.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg mb-2">{highlightText(doc.title, query)}</h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{doc.description ? highlightText(doc.description, query) : 'Aucune description'}</p>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {doc.tags.map((tag) => <span key={tag} className="px-2 py-1 text-xs rounded-md bg-primary/10 text-primary">{highlightText(tag, query)}</span>)}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="uppercase">{doc.type}</span>
                      <span>•</span>
                      <span>{doc.owner.name}</span>
                      <span>•</span>
                      <span>{new Date(doc.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="shadow-card">
            <CardContent className="p-12 text-center">
              <SearchIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Aucun résultat</h3>
              <p className="text-muted-foreground">
                Aucun document ne correspond à votre recherche
                {query && ` "${query}"`}
                {activeFiltersCount > 0 && ' avec les filtres appliqués'}
              </p>
              {activeFiltersCount > 0 && <Button variant="outline" className="mt-4" onClick={handleResetFilters}>Réinitialiser les filtres</Button>}
            </CardContent>
          </Card>
        )
      ) : (
        <Card className="shadow-card">
          <CardContent className="p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Recherchez parmi vos documents</h3>
            <p className="text-muted-foreground">Utilisez la barre de recherche et les filtres pour trouver vos documents</p>
          </CardContent>
        </Card>
      )}

      {/* Filters Modal */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" /> Filtres avancés
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Type */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Type de document</Label>
              <div className="grid grid-cols-2 gap-3">
                {documentTypes.map((type) => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition">
                    <Checkbox checked={filters.type.includes(type)} onCheckedChange={() => toggleFilter('type', type)} />
                    <span className="text-sm uppercase">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Owner */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Propriétaire</Label>
              <div className="grid grid-cols-2 gap-3">
                {owners.map((owner) => (
                  <label key={owner} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition">
                    <Checkbox checked={filters.owner.includes(owner)} onCheckedChange={() => toggleFilter('owner', owner)} />
                    <span className="text-sm">{owner}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Tags</Label>
              <div className="grid grid-cols-3 gap-3">
                {allTags.map((tag) => (
                  <label key={tag} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition">
                    <Checkbox checked={filters.tags.includes(tag)} onCheckedChange={() => toggleFilter('tags', tag)} />
                    <span className="text-sm">{tag}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Status */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Statut</Label>
              <div className="grid grid-cols-3 gap-3">
                {statuses.map((status) => (
                  <label key={status} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition">
                    <Checkbox checked={filters.status.includes(status)} onCheckedChange={() => toggleFilter('status', status)} />
                    <span className="text-sm capitalize">{status}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Dates */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Période</Label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Date de début</Label>
                  <Input type="date" value={filters.dateFrom} onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Date de fin</Label>
                  <Input type="date" value={filters.dateTo} onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))} />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleResetFilters}>Réinitialiser</Button>
            <Button onClick={handleApplyFilters}>Appliquer les filtres</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
