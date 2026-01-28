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
  tags?: string[];
  replace?: boolean;
}

export interface UpdateDocumentParams {
  name?: string; 
  category?: string;
  tags?: string[];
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
   * Récupère tous les documents avec un filtre optionnel par tag
   * Optimisé pour éviter d'envoyer un paramètre vide qui ferait planter NestJS
   */
  getAll: async (token: string, tag?: string): Promise<DocumentItem[]> => {
    // 1. On construit l'URL de base
    let url = `${API_BASE}/me/documents`;

    // 2. On n'ajoute le query param que si le tag a une vraie valeur (non vide)
    if (tag && tag.trim() !== "") {
      url += `?tag=${encodeURIComponent(tag.trim())}`;
    }

    const res = await axios.get<DocumentItem[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    return res.data;
  },

  /**
   * Récupère le flux binaire d'un fichier
   */
  getFileBlob: async (id: string, token: string): Promise<Blob> => {
    const res = await axios.get<Blob>(`${API_BASE}/me/documents/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob", // Crucial pour l'aperçu et le téléchargement
    });
    return res.data;
  },
  /**
   * Télécharge un fichier sur le poste client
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
   * Upload un ou plusieurs fichiers avec gestion de la progression
   * Corrigé pour correspondre au DTO (tags en tant que string)
   */
  upload: async (
    files: File[],
    token: string,
    params: UploadDocumentParams = {},
    onProgress?: (progressEvent: any) => void
  ): Promise<UploadResponse> => {
    const formData = new FormData();

    // 1. Ajout de la catégorie
    if (params.category) {
      formData.append("category", params.category);
    }

    // 2. Ajout du flag de remplacement
    if (params.replace) {
      formData.append("replace", "true");
    }
    
    // 3. CORRECTION DES TAGS : 
    // Puisque le DTO attend une string (@IsString), on joint le tableau avec des virgules.
    if (params.tags && params.tags.length > 0) {
      const tagsString = params.tags.join(",");
      formData.append("tags", tagsString);
    }

    // 4. Ajout des fichiers
    files.forEach((file) => {
      formData.append("files", file);
    });

    try {
      const config: any = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      };
      
      if (onProgress) {
        config.onUploadProgress = onProgress;
      }
      
      const res = await axios.post<UploadResponse>(
        `${API_BASE}/me/documents/upload`,
        formData,
        config
      );
      
      return res.data;
    } catch (err: any) {
      // On laisse l'erreur remonter pour que le composant la gère (doublons, etc.)
      throw err;
    }
  },
  /**
   * Met à jour les métadonnées d'un document (nom, catégorie, tags)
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
   * Suppression souple (envoi à la corbeille)
   */
  remove: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(`${API_BASE}/me/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  },

  /**
   * Restaure un document depuis la corbeille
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
   * Suppression définitive du document
   */
  permanentDelete: async (id: string, token: string): Promise<MessageResponse> => {
    const res = await axios.delete<MessageResponse>(
      `${API_BASE}/me/documents/${id}/permanent`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.data;
  },
};