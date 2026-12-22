import type { AxiosProgressEvent } from "axios";
import { api, saveBlob } from "@/lib/api";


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

/**
 * Espace personnel. Le paramètre `token` est conservé pour compatibilité :
 * le client `api` ajoute déjà le jeton de la session.
 */
const auth = (token?: string) => (token ? { Authorization: `Bearer ${token}` } : {});

export const personalDocumentsService = {
  getAll: async (token: string, tag?: string): Promise<DocumentItem[]> => {
    const params = tag?.trim() ? { tag: tag.trim() } : undefined;
    const res = await api.get<DocumentItem[]>("/me/documents", { params, headers: auth(token) });
    return res.data;
  },

  getFileBlob: async (id: string, token: string): Promise<Blob> => {
    const res = await api.get<Blob>(`/me/documents/${id}/download`, { headers: auth(token), responseType: "blob" });
    return res.data;
  },

  download: async (id: string, token: string, filename?: string): Promise<void> => {
    const blob = await personalDocumentsService.getFileBlob(id, token);
    saveBlob(blob, filename || `document-${id}`);
  },

  upload: async (
    files: File[],
    token: string,
    params: UploadDocumentParams = {},
    onProgress?: (progressEvent: AxiosProgressEvent) => void,
  ): Promise<UploadResponse> => {
    const formData = new FormData();
    if (params.category) formData.append("category", params.category);
    if (params.replace) formData.append("replace", "true");
    if (params.tags?.length) formData.append("tags", params.tags.join(","));
    files.forEach((file) => formData.append("files", file));

    const res = await api.post<UploadResponse>("/me/documents/upload", formData, {
      headers: auth(token),
      onUploadProgress: onProgress,
    });
    return res.data;
  },

  update: async (id: string, data: UpdateDocumentParams, token: string): Promise<DocumentItem> => {
    const res = await api.patch<DocumentItem>(`/me/documents/${id}`, data, { headers: auth(token) });
    return res.data;
  },

  remove: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await api.delete<MessageResponse>(`/me/documents/${id}`, { headers: auth(token) });
    return res.data;
  },

  restore: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await api.post<MessageResponse>(`/me/documents/${id}/restore`, {}, { headers: auth(token) });
    return res.data;
  },

  permanentDelete: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await api.delete<MessageResponse>(`/me/documents/${id}/permanent`, { headers: auth(token) });
    return res.data;
  },
};
