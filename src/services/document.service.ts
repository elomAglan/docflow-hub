import { api, unwrap } from "@/lib/api";

/* ─── TYPES ──────────────────────────────────────────────── */

/** Métadonnées pour un fichier individuel (upload multi-catégories) */
export interface FileMeta {
  filename: string;   // Doit correspondre exactement à file.name
  categoryId: string;
  description?: string;
  tags?: string;
  visibility?: 'private' | 'public';
}

/** Mode simple : tous les fichiers → même catégorie */
export interface UploadDocumentPayload {
  files: File[];
  categoryId: string;
  description?: string;
  tags?: string;
  visibility?: 'private' | 'public';
  replace?: boolean;
}

/** Mode multi : chaque fichier a sa propre catégorie */
export interface UploadMultiCategoryPayload {
  files: File[];
  filesMetadata: FileMeta[];  // Un FileMeta par fichier
  description?: string;       // Fallback global si pas défini dans FileMeta
  tags?: string;
  visibility?: 'private' | 'public';
  replace?: boolean;
}

export interface UpdateDocumentPayload {
  originalName?: string;
  description?: string;
  tags?: string;
  visibility?: 'private' | 'public';
  categoryId?: string;
}

export interface Document {
  id: string;
  originalName?: string;
  description?: string;
  tags?: string[];
  type?: string;
  owner?: { id: string; name: string; email?: string };
  company?: { id: string; name: string };
  category?: { id: string; name: string };
  department?: { id: string; name: string };
  visibility?: 'private' | 'public';
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string;
  archivedAt?: string;
  size?: number;
  mime?: string;
  url?: string;
  previewUrl?: string;
}

export interface Category {
  id: string;
  name: string;
}

/* ─── SERVICE ─────────────────────────────────────────────── */

export const documentService = {

  // ── Upload simple (tous les fichiers → même catégorie) ───────
  upload: async (payload: UploadDocumentPayload) => {
    if (!payload.categoryId) throw new Error('La catégorie est obligatoire');
    if (!payload.files?.length) throw new Error('Aucun fichier sélectionné');

    const formData = new FormData();
    payload.files.forEach(file => formData.append('files', file));
    formData.append('categoryId', payload.categoryId);
    if (payload.description) formData.append('description', payload.description);
    if (payload.tags) formData.append('tags', payload.tags);
    if (payload.visibility) formData.append('visibility', payload.visibility);
    if (payload.replace) formData.append('replace', 'true');

    return _postUpload(formData);
  },

  // ── Upload multi-catégories (un categoryId par fichier) ──────
  uploadMultiCategory: async (payload: UploadMultiCategoryPayload) => {
    if (!payload.files?.length) throw new Error('Aucun fichier sélectionné');
    if (!payload.filesMetadata?.length) throw new Error('filesMetadata obligatoire');

    if (payload.files.length !== payload.filesMetadata.length) {
      throw new Error('Le nombre de fichiers et de métadonnées doit être identique');
    }

    // Vérifier que chaque fichier a une catégorie
    for (const file of payload.files) {
      const meta = payload.filesMetadata.find(m => m.filename === file.name);
      if (!meta?.categoryId) {
        throw new Error(`Catégorie manquante pour "${file.name}"`);
      }
    }

    const formData = new FormData();
    payload.files.forEach(file => formData.append('files', file));
    formData.append('filesMetadata', JSON.stringify(payload.filesMetadata));
    if (payload.description) formData.append('description', payload.description);
    if (payload.tags) formData.append('tags', payload.tags);
    if (payload.visibility) formData.append('visibility', payload.visibility);
    if (payload.replace) formData.append('replace', 'true');

    return _postUpload(formData);
  },

  // ── Lecture ──────────────────────────────────────────────────
  getAll: (): Promise<Document[]> => api.get<Document[]>("/documents").then(unwrap),

  findArchived: (): Promise<Document[]> => api.get<Document[]>("/documents/archived").then(unwrap),

  findTrash: (): Promise<Document[]> => api.get<Document[]>("/documents/trash").then(unwrap),

  getById: (id: string): Promise<Document> => api.get<Document>(`/documents/${id}`).then(unwrap),

  downloadFile: (id: string): Promise<Blob> =>
    api.get<Blob>(`/documents/${id}/file`, { responseType: "blob" }).then(unwrap),

  // ── Modification ─────────────────────────────────────────────
  update: (id: string, payload: UpdateDocumentPayload): Promise<Document> =>
    api.patch<Document>(`/documents/${id}`, payload).then(unwrap),

  // ── Suppression / Restauration ───────────────────────────────
  delete: async (id: string): Promise<void> => {
    await api.delete(`/documents/${id}`);
  },

  restore: async (id: string): Promise<void> => {
    await api.patch(`/documents/${id}/restore`);
  },

  permanentDelete: async (id: string): Promise<void> => {
    await api.delete(`/documents/${id}/permanent`);
  },

  archive: async (id: string): Promise<void> => {
    await api.patch(`/documents/${id}/archive`);
  },

  restoreArchive: async (id: string): Promise<void> => {
    await api.patch(`/documents/${id}/restore-archive`);
  },

  getCategories: (): Promise<Category[]> => api.get<Category[]>("/categories").then(unwrap),
};

/* ─── HELPER INTERNE ─────────────────────────────────────── */

function _postUpload(formData: FormData) {
  // Content-Type multipart (avec sa « boundary ») est fixé automatiquement par le navigateur
  return api.post("/documents/upload", formData).then(unwrap);
}
