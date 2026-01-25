import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, User, Calendar, HardDrive, X } from 'lucide-react';

interface DocumentFiltersProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  ownerFilter: string;
  setOwnerFilter: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  sizeFilter: string;
  setSizeFilter: (val: string) => void;
  allCategories: { id: string; name: string }[];
  hasActiveFilters: boolean;
  resetFilters: () => void;
}

export const DocumentFilters: React.FC<DocumentFiltersProps> = ({
  searchQuery, setSearchQuery,
  ownerFilter, setOwnerFilter,
  startDate, setStartDate,
  endDate, setEndDate,
  categoryFilter, setCategoryFilter,
  sizeFilter, setSizeFilter,
  allCategories,
  hasActiveFilters,
  resetFilters
}) => {
  return (
<Card className="shrink-0 shadow-sm border-slate-200">
  <CardContent className="p-3">
    {/* Ligne 1 : Nom, Propriétaire, Dates */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-3">
      <div className="relative w-full">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
        <Input 
          className="pl-9 h-9 w-full bg-white truncate" 
          placeholder="Nom ou tag..." 
          value={searchQuery} 
          onChange={(e) => setSearchQuery(e.target.value)} 
        />
      </div>

      <div className="relative w-full">
        <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
        <Input 
          className="pl-9 h-9 w-full bg-white truncate" 
          placeholder="Propriétaire..." 
          value={ownerFilter} 
          onChange={(e) => setOwnerFilter(e.target.value)} 
        />
      </div>

      <div className="relative w-full">
        <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
        <Input 
          type="date" 
          className="pl-9 h-9 w-full bg-white text-xs" 
          value={startDate} 
          onChange={(e) => setStartDate(e.target.value)} 
        />
      </div>

      <div className="relative w-full">
        <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
        <Input 
          type="date" 
          className="pl-9 h-9 w-full bg-white text-xs" 
          value={endDate} 
          onChange={(e) => setEndDate(e.target.value)} 
        />
      </div>
    </div>

    {/* Ligne 2 : Catégorie, Taille, Bouton Effacer */}
    <div className="flex flex-wrap items-center gap-2">
      <select 
        className="h-9 rounded-md border border-input bg-white px-3 text-sm flex-1 min-w-[120px]" 
        value={categoryFilter} 
        onChange={(e) => setCategoryFilter(e.target.value)}
      >
        <option value="">Toutes les catégories</option>
        {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
      </select>

      <div className="relative flex-1 min-w-[120px]">
        <HardDrive className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
        <select 
          className="pl-9 w-full h-9 rounded-md border border-input bg-white text-sm" 
          value={sizeFilter} 
          onChange={(e) => setSizeFilter(e.target.value)}
        >
          <option value="all">Toutes les tailles</option>
          <option value="small">Petit (&lt; 1 Mo)</option>
          <option value="medium">Moyen (1 - 10 Mo)</option>
          <option value="large">Gros (&gt; 10 Mo)</option>
        </select>
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-slate-600 flex-shrink-0">
          <X className="w-4 h-4 mr-1" /> Effacer
        </Button>
      )}
    </div>
  </CardContent>
</Card>

  );
};
