import { Button } from '@/components/ui/button';
import { Download, Archive, Trash2, X, Table2, LayoutGrid } from 'lucide-react';

export const DocumentToolbar = ({ selectedCount, viewMode, setViewMode, onBulkDelete, onClearSelection }) => (
  <div className="flex items-center justify-between px-1">
    <div className="flex items-center gap-2">
      {selectedCount > 0 && (
        <div className="flex items-center gap-1 bg-blue-600 text-white px-2 py-1 rounded-md">
          <span className="text-xs font-bold px-2 border-r border-blue-500 mr-1">{selectedCount}</span>
          <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-blue-500"><Download className="w-3.5 h-3.5" /></Button>
          <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-blue-500" onClick={onBulkDelete}><Trash2 className="w-3.5 h-3.5" /></Button>
          <Button variant="ghost" size="sm" className="h-7 p-0" onClick={onClearSelection}><X className="w-4 h-4" /></Button>
        </div>
      )}
    </div>

    <div className="flex bg-slate-100 p-0.5 rounded-md border">
      <Button 
        variant="ghost" size="sm" 
        className={`h-7 w-8 p-0 ${viewMode === 'table' ? 'bg-white shadow-sm text-blue-600' : ''}`}
        onClick={() => setViewMode('table')}
      ><Table2 className="w-4 h-4" /></Button>
      <Button 
        variant="ghost" size="sm" 
        className={`h-7 w-8 p-0 ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : ''}`}
        onClick={() => setViewMode('grid')}
      ><LayoutGrid className="w-4 h-4" /></Button>
    </div>
  </div>
);