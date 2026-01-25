// components/documents/DocumentPreview.tsx
import { X, ZoomIn, ZoomOut, Maximize, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const DocumentPreview = ({ doc, url, onClose, loading, zoom, setZoom }) => {
  if (!doc) return null;
  
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4">
       {/* Gardez ici tout le JSX du bloc "MODAL DE PREVISUALISATION" de votre fichier initial */}
    </div>
  );
};