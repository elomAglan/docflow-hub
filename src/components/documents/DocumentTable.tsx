import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Document as DocumentType } from '@/services/document.service';

interface DocumentTableProps {
  documents: DocumentType[];
  viewMode: 'grid' | 'table';
  selectedIds: string[];
  toggleSelect: (id: string) => void;
  toggleSelectAll: () => void;
  handleView: (doc: DocumentType) => void;
  getFileIcon: (doc: DocumentType) => string;
  formatFileSize: (bytes?: number) => string;
  ActionMenu: React.FC<{ doc: DocumentType }>;
}

export const DocumentTable: React.FC<DocumentTableProps> = ({
  documents,
  viewMode,
  selectedIds,
  toggleSelect,
  toggleSelectAll,
  handleView,
  getFileIcon,
  formatFileSize,
  ActionMenu
}) => {
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4">
        {documents.map((doc) => (
          <Card
            key={doc.id}
            className={`group relative overflow-hidden border-slate-200 hover:shadow-md transition-all ${selectedIds.includes(doc.id) ? 'ring-2 ring-blue-500' : ''}`}
          >
            <div className="aspect-square bg-slate-50 flex items-center justify-center relative">
              <div className={`absolute top-2 left-2 z-10 ${selectedIds.includes(doc.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
              </div>
              <img src={getFileIcon(doc)} alt="" className="w-12 h-12 object-contain transition-transform group-hover:scale-110" />
              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100">
                <ActionMenu doc={doc} />
              </div>
            </div>
            <CardContent className="p-2 border-t bg-white cursor-pointer" onClick={() => handleView(doc)}>
              <h3 className="text-xs font-semibold text-slate-700 truncate" title={doc.originalName}>{doc.originalName}</h3>
              <div className="flex justify-between items-center mt-1">
                <span className="text-[10px] text-slate-400">{formatFileSize(doc.size)}</span>
                <Badge variant="secondary" className="text-[9px] h-4 px-1 truncate">{doc.category?.name || 'Autre'}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <table className="w-full text-left border-separate border-spacing-0 text-sm">
      <thead className="bg-slate-50 sticky top-0 z-20">
        <tr>
          <th className="p-2 pl-4 w-10 border-b">
            <Checkbox 
              checked={selectedIds.length === documents.length && documents.length > 0} 
              onCheckedChange={toggleSelectAll} 
            />
          </th>
          <th className="p-2 border-b font-semibold">Nom</th>
          <th className="p-2 border-b font-semibold hidden md:table-cell">Catégorie</th>
          <th className="p-2 border-b font-semibold hidden md:table-cell">Taille</th>
          <th className="p-2 border-b font-semibold hidden lg:table-cell">Propriétaire</th>
          <th className="p-2 border-b font-semibold hidden lg:table-cell">Date</th>
          <th className="p-2 pr-4 border-b text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">
        {documents.map((doc) => (
          <tr key={doc.id} className={`group hover:bg-slate-50/80 transition-colors ${selectedIds.includes(doc.id) ? 'bg-blue-50/30' : ''}`}>
            <td className="p-2 pl-4 text-center">
              <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
            </td>
            <td className="p-2 cursor-pointer" onClick={() => handleView(doc)}>
              <div className="flex items-center gap-3">
                <img src={getFileIcon(doc)} className="w-6 h-6 object-contain shrink-0" alt="" />
                <span className="font-medium text-slate-700 truncate max-w-[180px] text-xs md:text-sm" title={doc.originalName}>{doc.originalName}</span>
              </div>
            </td>
            <td className="p-2 hidden md:table-cell"><Badge variant="outline" className="font-normal text-xs truncate">{doc.category?.name || '-'}</Badge></td>
            <td className="p-2 hidden md:table-cell text-xs text-slate-500">{formatFileSize(doc.size)}</td>
            <td className="p-2 hidden lg:table-cell text-xs text-slate-500 truncate">{doc.owner?.name || '-'}</td>
            <td className="p-2 hidden lg:table-cell text-xs text-slate-500">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}</td>
            <td className="p-2 pr-4 text-right"><ActionMenu doc={doc} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
