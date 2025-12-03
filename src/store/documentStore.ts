import { create } from 'zustand';

export interface Document {
  id: string;
  title: string;
  type: 'pdf' | 'docx' | 'xlsx' | 'image';
  size: number;
  tags: string[];
  owner: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
  previewUrl: string;
  status: 'active' | 'archived' | 'deleted';
  category?: string;
  description?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: {
    id: string;
    name: string;
  };
  action: 'UPLOAD' | 'DOWNLOAD' | 'VIEW' | 'EDIT' | 'DELETE' | 'SHARE';
  details: string;
  meta?: {
    ip?: string;
    userAgent?: string;
  };
}

interface DocumentStore {
  documents: Document[];
  selectedDocument: Document | null;
  viewMode: 'table' | 'grid';
  setDocuments: (documents: Document[]) => void;
  setSelectedDocument: (document: Document | null) => void;
  setViewMode: (mode: 'table' | 'grid') => void;
}

export const useDocumentStore = create<DocumentStore>((set) => ({
  documents: [],
  selectedDocument: null,
  viewMode: 'table',
  setDocuments: (documents) => set({ documents }),
  setSelectedDocument: (document) => set({ selectedDocument: document }),
  setViewMode: (mode) => set({ viewMode: mode }),
}));
