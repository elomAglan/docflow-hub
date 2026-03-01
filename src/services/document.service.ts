// @/services/document.service.ts

const API_BASE_URL = 'http://localhost:3000';

const getAuthToken = (): string | null =>
  localStorage.getItem('token') || localStorage.getItem('access_token');

const getAuthHeaders = (isFormData = false): HeadersInit => {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';
  return headers;
};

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
  getAll: async (): Promise<Document[]> => {
    const res = await fetch(`${API_BASE_URL}/documents`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer les documents');
    return res.json();
  },

  findArchived: async (): Promise<Document[]> => {
    const res = await fetch(`${API_BASE_URL}/documents/archived`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer les documents archivés');
    return res.json();
  },

  findTrash: async (): Promise<Document[]> => {
    const res = await fetch(`${API_BASE_URL}/documents/trash`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer la corbeille');
    return res.json();
  },

  getById: async (id: string): Promise<Document> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Document non trouvé');
    return res.json();
  },

  downloadFile: async (id: string): Promise<Blob> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/file`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur de téléchargement');
    return res.blob();
  },

  // ── Modification ─────────────────────────────────────────────
  update: async (id: string, payload: UpdateDocumentPayload): Promise<Document> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const e: any = new Error(err.message || 'Impossible de mettre à jour le document');
      e.response = { data: err, status: res.status };
      throw e;
    }
    return res.json();
  },

  // ── Suppression / Restauration ───────────────────────────────
  delete: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'DELETE', headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de supprimer le document');
  },

  restore: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/restore`, {
      method: 'PATCH', headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de restaurer le document');
  },

  permanentDelete: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/permanent`, {
      method: 'DELETE', headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de supprimer définitivement');
  },

  archive: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/archive`, {
      method: 'PATCH', headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Impossible d'archiver le document");
  },

  restoreArchive: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/restore-archive`, {
      method: 'PATCH', headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Impossible de restaurer depuis l'archive");
  },

  getCategories: async (): Promise<Category[]> => {
    const res = await fetch(`${API_BASE_URL}/categories`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer les catégories');
    return res.json();
  },
};

/* ─── HELPER INTERNE ─────────────────────────────────────── */

async function _postUpload(formData: FormData) {
  const token = localStorage.getItem('token') || localStorage.getItem('access_token');
  const res = await fetch(`${API_BASE_URL}/documents/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e: any = new Error(err.message || "Erreur lors de l'upload");
    e.response = { data: err, status: res.status };
    throw e;
  }
  return res.json();
}