import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, User, Calendar, HardDrive, X, RotateCcw } from 'lucide-react';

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
    <Card className="shrink-0 shadow-sm border-slate-200 bg-white rounded-2xl">
      <CardContent className="p-4">
        {/* Ligne 1 : Nom, Propriétaire, Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <div className="relative w-full">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <Input 
              className="pl-9 h-10 w-full bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950 rounded-xl" 
              placeholder="Rechercher par nom ou tag..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
            />
          </div>

          <div className="relative w-full">
            <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <Input 
              className="pl-9 h-10 w-full bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950 rounded-xl" 
              placeholder="Propriétaire..." 
              value={ownerFilter} 
              onChange={(e) => setOwnerFilter(e.target.value)} 
            />
          </div>

          <div className="relative w-full">
            <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <Input 
              type="date" 
              className="pl-9 h-10 w-full bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950 rounded-xl text-xs" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
            />
          </div>

          <div className="relative w-full">
            <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <Input 
              type="date" 
              className="pl-9 h-10 w-full bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-slate-950 rounded-xl text-xs" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)} 
            />
          </div>
        </div>

        {/* Ligne 2 : Catégorie, Taille, Bouton Effacer */}
        <div className="flex flex-wrap items-center gap-3">
          <select 
            className="h-10 rounded-xl border-none bg-slate-50 px-3 text-sm flex-1 min-w-[150px] outline-none focus:ring-1 ring-slate-950 transition-all text-slate-600" 
            value={categoryFilter} 
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">Toutes les catégories</option>
            {allCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>

          <div className="relative flex-1 min-w-[150px]">
            <HardDrive className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <select 
              className="pl-9 w-full h-10 rounded-xl border-none bg-slate-50 text-sm outline-none focus:ring-1 ring-slate-950 transition-all text-slate-600" 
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
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={resetFilters} 
              className="h-10 text-slate-500 hover:text-black hover:bg-slate-100 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-2" /> 
              Réinitialiser
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};