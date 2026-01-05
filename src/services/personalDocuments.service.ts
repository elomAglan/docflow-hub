import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

// --- TYPES ---

export interface DocumentItem {
  id: string;
  originalName: string;
  filename: string;
  mime: string;
  size: number;
  path: string;
  description?: string;
  tags?: string[]; 
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  category?: string; 
}

export interface UploadResponse {
  message: string;
  count: number;
  documents: DocumentItem[];
}

export interface MessageResponse {
  message: string;
}

export interface UploadDocumentParams {
  category?: string;    
  description?: string; 
  tags?: string;        
}

// --- UTILITAIRES EXPORTÉS ---

export const getFileIcon = (fileName: string): string => {
  if (!fileName) return '/png/file.png';
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  
  const iconMap: Record<string, string> = {
    pdf: '/png/pdf.png',
    doc: '/png/word.png',
    docx: '/png/word.png',
    xls: '/png/excel.png',
    xlsx: '/png/excel.png',
    ppt: '/png/power point.png',
    pptx: '/png/power point.png',
    jpg: '/png/image.png',
    png: '/png/image.png',
    txt: '/png/file.png'
  };

  return iconMap[ext] || '/png/file.png';
};

// --- SERVICE ---

export const personalDocumentsService = {
  
  /**
   * Lister tous les documents personnels
   */
  getAll: async (token: string): Promise<DocumentItem[]> => {
    const res = await axios.get<DocumentItem[]>(
      `${API_BASE}/me/documents`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  /**
   * ✅ RÉCUPÉRER LE BLOB (Pour la prévisualisation)
   * Cette méthode est cruciale pour l'affichage dans le modal sans forcer le téléchargement
   */
  getFileBlob: async (id: string, token: string): Promise<Blob> => {
    const res = await axios.get<Blob>(
      `${API_BASE}/me/documents/${id}/download`,
      {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      }
    );
    return res.data;
  },

  /**
   * Télécharger un fichier (Action de téléchargement classique)
   */
  download: async (id: string, token: string, filename?: string): Promise<void> => {
    const res = await axios.get<Blob>(
      `${API_BASE}/me/documents/${id}/download`,
      {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      }
    );

    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename || `document-${id}`);
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /**
   * Upload de documents
   */
  upload: async (
    files: File[],
    token: string,
    params: UploadDocumentParams = {}
  ): Promise<UploadResponse> => {
    const formData = new FormData();
    
    if (params.category) formData.append("category", params.category);
    if (params.description) formData.append("description", params.description);
    if (params.tags) formData.append("tags", params.tags);
    
    files.forEach((file) => {
      formData.append("files", file);
    });

    const res = await axios.post<UploadResponse>(
      `${API_BASE}/me/documents/upload`,
      formData,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  /**
   * Suppression (Soft Delete)
   */
  remove: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(
      `${API_BASE}/me/documents/${id}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  /**
   * Restauration
   */
  restore: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.post<MessageResponse>(
      `${API_BASE}/me/documents/${id}/restore`,
      {}, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  /**
   * Suppression définitive
   */
  permanentDelete: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(
      `${API_BASE}/me/documents/${id}/permanent`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },
};