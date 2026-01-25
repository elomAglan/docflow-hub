import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Lock, Globe } from 'lucide-react';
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
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5 p-5">
        {documents.map((doc) => (
          <Card
            key={doc.id}
            className={`group relative overflow-hidden border-slate-200 hover:shadow-lg transition-all duration-300 ${
              selectedIds.includes(doc.id) ? 'ring-2 ring-blue-500 shadow-md' : ''
            }`}
          >
            <div className="aspect-square bg-slate-50 flex items-center justify-center relative">
              <div className={`absolute top-2 left-2 z-10 ${selectedIds.includes(doc.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
              </div>
              <img src={getFileIcon(doc)} alt="" className="w-12 h-12 object-contain" />
              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100">
                <ActionMenu doc={doc} />
              </div>
            </div>
            <CardContent className="p-3 border-t bg-white cursor-pointer" onClick={() => handleView(doc)}>
              <h3 className="text-[11px] font-bold text-slate-700 truncate mb-1" title={doc.originalName}>
                {doc.originalName}
              </h3>
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-400 font-medium">{formatFileSize(doc.size)}</span>
                <Badge variant="secondary" className="text-[9px] h-3.5 px-1 bg-slate-100 text-slate-500 border-none uppercase">
                  {doc.category?.name || 'Fichier'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full">
      <table className="w-full text-left border-separate border-spacing-0">
        <thead className="bg-slate-50/50 sticky top-0 z-20 backdrop-blur-md">
          <tr>
            <th className="py-3 pl-6 w-12 border-b border-slate-200">
              <Checkbox 
                checked={selectedIds.length === documents.length && documents.length > 0} 
                onCheckedChange={toggleSelectAll} 
              />
            </th>
            <th className="py-3 px-4 border-b border-slate-200 font-bold text-slate-800 text-[13px]">Nom du document</th>
            <th className="py-3 px-4 border-b border-slate-200 font-bold text-slate-800 text-[13px] hidden md:table-cell">Catégorie</th>
            <th className="py-3 px-4 border-b border-slate-200 font-bold text-slate-800 text-[13px] hidden sm:table-cell">Taille</th>
            <th className="py-3 px-4 border-b border-slate-200 font-bold text-slate-800 text-[13px] hidden lg:table-cell text-center">Statut</th>
            <th className="py-3 px-4 border-b border-slate-200 font-bold text-slate-800 text-[13px] hidden md:table-cell">Ajouté le</th>
            <th className="py-3 pr-6 border-b border-slate-200 text-right font-bold text-slate-800 text-[13px]">Actions</th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {documents.map((doc) => (
            <tr 
              key={doc.id} 
              className={`group hover:bg-blue-50/20 transition-colors duration-150 ${
                selectedIds.includes(doc.id) ? 'bg-blue-50/40' : ''
              }`}
            >
              <td className="py-3.5 pl-6 border-b border-slate-100">
                <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
              </td>
              <td className="py-3.5 px-4 border-b border-slate-100 cursor-pointer" onClick={() => handleView(doc)}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-slate-50 rounded-md border border-slate-100">
                    <img src={getFileIcon(doc)} className="w-5 h-5 object-contain" alt="" />
                  </div>
                  <span 
                    className="font-semibold text-slate-700 truncate max-w-[250px] lg:max-w-[450px] text-sm" 
                    title={doc.originalName}
                  >
                    {doc.originalName}
                  </span>
                </div>
              </td>
              <td className="py-3.5 px-4 border-b border-slate-100 hidden md:table-cell">
                <Badge variant="outline" className="font-medium text-[11px] py-0.5 px-2 text-slate-500 border-slate-200">
                  {doc.category?.name || 'Non classé'}
                </Badge>
              </td>
              <td className="py-3.5 px-4 border-b border-slate-100 hidden sm:table-cell text-xs font-medium text-slate-500">
                {formatFileSize(doc.size)}
              </td>
              <td className="py-3.5 px-4 border-b border-slate-100 hidden lg:table-cell text-center">
                {doc.visibility === 'public' ? (
                  <div className="flex justify-center" title="Public"><Globe className="w-4 h-4 text-emerald-500" /></div>
                ) : (
                  <div className="flex justify-center" title="Privé"><Lock className="w-4 h-4 text-slate-300" /></div>
                )}
              </td>
              <td className="py-3.5 px-4 border-b border-slate-100 hidden md:table-cell text-xs text-slate-500 whitespace-nowrap">
                {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('fr-FR') : '-'}
              </td>
              <td className="py-3.5 pr-6 border-b border-slate-100 text-right">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                   <ActionMenu doc={doc} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};