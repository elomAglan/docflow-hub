// @/services/document.service.ts

export interface UploadDocumentPayload {
  files: File[];
  description?: string;
  tags?: string; // Chaîne séparée par des virgules
  categoryId: string;
  visibility?: 'private' | 'public';
}

export interface UpdateDocumentPayload {
  description?: string;
  tags?: string;
  visibility?: 'private' | 'public';
  categoryId?: string;
}

export interface Document {
  id: string;
  description?: string;
  tags?: string[];
  type?: string;
  owner?: { id: string; name: string; email?: string };
  company?: { id: string; name: string };
  category?: { id: string; name: string };
  visibility?: 'private' | 'public';
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string;
  archivedAt?: string; // 🔹 Nouveau champ pour archivage
  size?: number;
  originalName?: string;
  mime?: string;
  url?: string;
  previewUrl?: string;
}

export interface Category {
  id: string;
  name: string;
}

const API_BASE_URL = 'http://localhost:3000';

const getAuthToken = (): string | null => {
  return localStorage.getItem('token') || localStorage.getItem('access_token');
};

const getAuthHeaders = (isFormData: boolean = false): HeadersInit => {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';
  return headers;
};

export const documentService = {
  // -----------------------------
  // Upload de documents
  // -----------------------------
  upload: async (payload: UploadDocumentPayload) => {
    if (!payload.categoryId) throw new Error('La catégorie est obligatoire');
    if (!payload.files || payload.files.length === 0) throw new Error('Aucun fichier sélectionné');

    const formData = new FormData();
    payload.files.forEach(file => formData.append('files', file));
    formData.append('categoryId', payload.categoryId);
    if (payload.description) formData.append('description', payload.description);
    if (payload.tags) formData.append('tags', payload.tags);
    if (payload.visibility) formData.append('visibility', payload.visibility);

    const res = await fetch(`${API_BASE_URL}/documents/upload`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: formData,
    });

    if (!res.ok) {
      throw new Error("Ce document existe déjà, veuillez changer le nom du fichier.");
    }

    return await res.json();
  },

  // -----------------------------
  // Récupérer tous les documents actifs
  // -----------------------------
  getAll: async (): Promise<Document[]> => {
    const res = await fetch(`${API_BASE_URL}/documents`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer les documents');
    const docs: Document[] = await res.json();
    return docs.map(doc => ({
      ...doc,
      url: doc.url?.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url}`,
      previewUrl: doc.previewUrl?.startsWith('http') ? doc.previewUrl : doc.previewUrl ? `${API_BASE_URL}${doc.previewUrl}` : undefined,
    }));
  },

  // -----------------------------
  // Récupérer les documents archivés
  // -----------------------------
  findArchived: async (): Promise<Document[]> => {
    const res = await fetch(`${API_BASE_URL}/documents/archived`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer les documents archivés');
    const docs: Document[] = await res.json();
    return docs.map(doc => ({
      ...doc,
      url: doc.url?.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url}`,
      previewUrl: doc.previewUrl?.startsWith('http') ? doc.previewUrl : doc.previewUrl ? `${API_BASE_URL}${doc.previewUrl}` : undefined,
    }));
  },

  // -----------------------------
  // Récupérer les documents supprimés
  // -----------------------------
  findTrash: async (): Promise<Document[]> => {
    const res = await fetch(`${API_BASE_URL}/documents/trash`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer la corbeille');
    const docs: Document[] = await res.json();
    return docs.map(doc => ({
      ...doc,
      url: doc.url?.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url}`,
      previewUrl: doc.previewUrl?.startsWith('http') ? doc.previewUrl : doc.previewUrl ? `${API_BASE_URL}${doc.previewUrl}` : undefined,
    }));
  },

  // -----------------------------
  // Récupérer un document par ID
  // -----------------------------
  getById: async (id: string): Promise<Document> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Document non trouvé');
    return await res.json();
  },

  // -----------------------------
  // Télécharger un fichier
  // -----------------------------
  downloadFile: async (id: string): Promise<Blob> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/file`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur de téléchargement');
    return await res.blob();
  },

  // -----------------------------
  // Supprimer (soft delete)
  // -----------------------------
  delete: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de supprimer le document');
  },

  // -----------------------------
  // Restaurer un document
  // -----------------------------
  restore: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/restore`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de restaurer le document');
  },

  // -----------------------------
  // Suppression définitive
  // -----------------------------
  permanentDelete: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/permanent`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de supprimer définitivement');
  },

  // -----------------------------
  // Mettre à jour un document
  // -----------------------------
  update: async (id: string, payload: UpdateDocumentPayload): Promise<Document> => {
    const token = getAuthToken();
    if (!token) throw new Error('Token manquant ou expiré.');

    const res = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('Erreur serveur lors de la mise à jour :', res.status, text);
      throw new Error('Impossible de mettre à jour le document');
    }

    return await res.json();
  },

  // -----------------------------
  // Archiver un document
  // -----------------------------
  archive: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/archive`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible d’archiver le document');
  },

  // -----------------------------
  // Restaurer depuis l’archive
  // -----------------------------
  restoreArchive: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/documents/${id}/restore-archive`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Impossible de restaurer le document depuis l’archive');
  },

  // -----------------------------
  // Récupérer toutes les catégories
  // -----------------------------
  getCategories: async (): Promise<Category[]> => {
    const res = await fetch(`${API_BASE_URL}/categories`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Impossible de récupérer les catégories');
    return await res.json();
  },
};
