import { Document as DocumentType } from '@/services/document.service';

export const formatFileSize = (bytes?: number) => {
  if (!bytes) return '0 B';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
};

export const getFileIcon = (doc: DocumentType) => {
  const ext = doc.originalName?.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return '/png/pdf.png';
  if (['jpg','jpeg','png','webp','svg'].includes(ext)) return '/png/image.png';
  if (['doc','docx'].includes(ext)) return '/png/word.png';
  if (['xls','xlsx','csv'].includes(ext)) return '/png/excel.png';
  if (['ppt','pptx'].includes(ext)) return '/png/power point.png';
  return '/png/file.png';
};