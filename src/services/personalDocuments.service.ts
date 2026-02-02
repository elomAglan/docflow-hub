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
  tags?: string[]; // En sortie de DB, c'est un tableau
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  category?: string;
}

export interface UploadResponse {
  message: string;
  savedCount?: number;
  documents: DocumentItem[];
  duplicates?: string[];
}

export interface MessageResponse {
  message: string;
}

export interface UploadDocumentParams {
  category?: string;
  tags?: string[];
  replace?: boolean;
}

// 🔹 CORRIGÉ : Doit correspondre exactement au DTO attendu par NestJS
export interface UpdateDocumentParams {
  name?: string;     // Backend utilise updateDto.name
  category?: string;
  tags?: string;     // Backend utilise updateDto.tags.split(',') -> nécessite une string
}

// --- UTILITAIRES ---

export const getFileIcon = (fileName: string): string => {
  if (!fileName) return "/png/file.png";
  const ext = fileName.split(".").pop()?.toLowerCase() || "";

  const iconMap: Record<string, string> = {
    pdf: "/png/pdf.png",
    doc: "/png/word.png",
    docx: "/png/word.png",
    xls: "/png/excel.png",
    xlsx: "/png/excel.png",
    ppt: "/png/power point.png",
    pptx: "/png/power point.png",
    jpg: "/png/image.png",
    png: "/png/image.png",
    webp: "/png/image.png",
    txt: "/png/file.png",
  };

  return iconMap[ext] || "/png/file.png";
};

// --- SERVICE ---

export const personalDocumentsService = {
  /**
   * Récupère tous les documents
   */
  getAll: async (token: string, tag?: string): Promise<DocumentItem[]> => {
    let url = `${API_BASE}/me/documents`;
    if (tag && tag.trim() !== "") {
      url += `?tag=${encodeURIComponent(tag.trim())}`;
    }

    const res = await axios.get<DocumentItem[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data;
  },

  /**
   * Flux binaire du fichier
   */
  getFileBlob: async (id: string, token: string): Promise<Blob> => {
    const res = await axios.get<Blob>(`${API_BASE}/me/documents/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
    });
    return res.data;
  },

  /**
   * Téléchargement
   */
  download: async (id: string, token: string, filename?: string): Promise<void> => {
    const blob = await personalDocumentsService.getFileBlob(id, token);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename || `document-${id}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /**
   * Upload (Prend un tableau de tags et le transforme en string pour le backend)
   */
  upload: async (
    files: File[],
    token: string,
    params: UploadDocumentParams = {},
    onProgress?: (progressEvent: any) => void
  ): Promise<UploadResponse> => {
    const formData = new FormData();

    if (params.category) formData.append("category", params.category);
    if (params.replace) formData.append("replace", "true");
    
    // Transformation tableau -> string pour NestJS split(',')
    if (params.tags && params.tags.length > 0) {
      formData.append("tags", params.tags.join(","));
    }

    files.forEach((file) => formData.append("files", file));

    const config: any = {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    };
    if (onProgress) config.onUploadProgress = onProgress;
    
    const res = await axios.post<UploadResponse>(`${API_BASE}/me/documents/upload`, formData, config);
    return res.data;
  },

  /**
   * MISE À JOUR (NOM, CATEGORY, TAGS)
   * 🔹 Les données "data" doivent déjà contenir tags sous forme de string
   */
  update: async (id: string, data: UpdateDocumentParams, token: string): Promise<DocumentItem> => {
    const res = await axios.patch<DocumentItem>(
      `${API_BASE}/me/documents/${id}`,
      data,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  /**
   * Suppression corbeille
   */
  remove: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(`${API_BASE}/me/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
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