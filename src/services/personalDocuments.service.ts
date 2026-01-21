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
  savedCount?: number;
  documents: DocumentItem[];
  duplicates?: string[];
}

export interface MessageResponse {
  message: string;
}

export interface UploadDocumentParams {
  category?: string;
  description?: string;
  tags?: string;
  replace?: boolean;
}

export interface UpdateDocumentParams {
  originalName?: string;
  category?: string;
  description?: string;
  tags?: string | string[];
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
  getAll: async (token: string): Promise<DocumentItem[]> => {
    const res = await axios.get<DocumentItem[]>(
      `${API_BASE}/me/documents`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  getFileBlob: async (id: string, token: string): Promise<Blob> => {
    const res = await axios.get<Blob>(`${API_BASE}/me/documents/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
    });
    return res.data;
  },

  download: async (id: string, token: string, filename?: string): Promise<void> => {
    const res = await axios.get<Blob>(`${API_BASE}/me/documents/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
    });

    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename || `document-${id}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  upload: async (
    files: File[],
    token: string,
    params: UploadDocumentParams = {},
    onProgress?: (progressEvent: any) => void
  ): Promise<UploadResponse> => {
    const formData = new FormData();

    if (params.category) formData.append("category", params.category);
    if (params.description) formData.append("description", params.description);
    if (params.tags) formData.append("tags", params.tags);
    if (params.replace) formData.append("replace", "true");

    files.forEach((file) => formData.append("files", file));

    try {
      const res = await axios.post<UploadResponse>(
        `${API_BASE}/me/documents/upload`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
          // ✅ FIX : Ajout de "as any" pour éviter l'erreur de compilation TS
          onUploadProgress: onProgress,
        } as any 
      );

      return res.data;
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.duplicates) {
        throw { response: { data } }; 
      }
      throw err;
    }
  },

  update: async (id: string, data: UpdateDocumentParams, token: string): Promise<DocumentItem> => {
    const res = await axios.patch<DocumentItem>(
      `${API_BASE}/me/documents/${id}`,
      data,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  remove: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(`${API_BASE}/me/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  },

  restore: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.post<MessageResponse>(
      `${API_BASE}/me/documents/${id}/restore`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },

  permanentDelete: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(
      `${API_BASE}/me/documents/${id}/permanent`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },
};