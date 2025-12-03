import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search as SearchIcon, FileText, Filter } from 'lucide-react';
import { mockDocuments } from '@/lib/mockData';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const results = query.trim()
    ? mockDocuments.filter((doc) =>
        doc.title.toLowerCase().includes(query.toLowerCase()) ||
        doc.description?.toLowerCase().includes(query.toLowerCase()) ||
        doc.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
      )
    : [];

  const handleSearch = () => {
    setHasSearched(true);
  };

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
    
    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-warning/30 text-foreground px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Recherche Avancée"
        description="Recherchez parmi tous vos documents avec des résultats instantanés"
      />

      {/* Search Bar */}
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Rechercher des documents, tags, contenu..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                }}
                className="pl-10 h-12 text-base"
              />
            </div>
            <Button onClick={handleSearch} size="lg" className="gap-2">
              <SearchIcon className="w-4 h-4" />
              Rechercher
            </Button>
            <Button variant="outline" size="lg" className="gap-2">
              <Filter className="w-4 h-4" />
              Filtres
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {hasSearched && (
        <>
          {results.length > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {results.length} résultat{results.length > 1 ? 's' : ''} trouvé{results.length > 1 ? 's' : ''}
                  {query && (
                    <>
                      {' '}pour "<span className="font-medium text-foreground">{query}</span>"
                    </>
                  )}
                </p>
              </div>

              <div className="space-y-4">
                {results.map((doc) => (
                  <Card
                    key={doc.id}
                    className="shadow-card hover:shadow-card-hover transition-shadow cursor-pointer"
                    onClick={() => navigate(`/documents/${doc.id}`)}
                  >
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                          <img
                            src={doc.previewUrl}
                            alt={doc.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg mb-2">
                            {highlightText(doc.title, query)}
                          </h3>
                          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                            {doc.description ? highlightText(doc.description, query) : 'Aucune description'}
                          </p>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {doc.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-1 text-xs rounded-md bg-primary/10 text-primary"
                              >
                                {highlightText(tag, query)}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="uppercase">{doc.type}</span>
                            <span>•</span>
                            <span>{doc.owner.name}</span>
                            <span>•</span>
                            <span>{new Date(doc.createdAt).toLocaleDateString('fr-FR')}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <Card className="shadow-card">
              <CardContent className="p-12 text-center">
                <SearchIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Aucun résultat</h3>
                <p className="text-muted-foreground">
                  Aucun document ne correspond à votre recherche "{query}"
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!hasSearched && (
        <Card className="shadow-card">
          <CardContent className="p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Recherchez parmi vos documents</h3>
            <p className="text-muted-foreground">
              Utilisez la barre de recherche pour trouver vos documents
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
