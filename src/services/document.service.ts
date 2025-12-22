export interface UploadDocumentPayload {
  files: File[];
  description?: string;
  tags?: string;          // Chaîne séparée par des virgules
  companyId?: string;     // Optionnel si tu veux lier à une entreprise
  visibility?: 'private' | 'public'; // Nouveau champ pour la visibilité
}

// Typage des documents récupérés depuis le backend
export interface Document {
  id: string;
  description?: string;
  tags?: string[];
  type?: string;
  owner?: { id: string; name: string; email?: string };
  company?: { id: string; name: string };
  visibility?: 'private' | 'public';
  createdAt: string;
  updatedAt?: string;
  size?: number;
  previewUrl?: string;
  originalName?: string;
  mime?: string;
}

/**
 * 🔹 Récupère le token JWT depuis le localStorage
 */
const getAuthToken = (): string | null => {
  return localStorage.getItem('token') || localStorage.getItem('access_token');
};

/**
 * 🔹 Headers par défaut avec authentification
 */
const getAuthHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const documentService = {
  /**
   * 🔹 Upload de documents vers le backend NestJS (avec JWT)
   */
  upload: async (payload: UploadDocumentPayload) => {
    const formData = new FormData();

    payload.files.forEach(file => formData.append('files', file));
    if (payload.description) formData.append('description', payload.description);
    if (payload.tags) formData.append('tags', payload.tags);
    if (payload.companyId) formData.append('companyId', payload.companyId);
    if (payload.visibility) formData.append('visibility', payload.visibility);

    const res = await fetch('http://localhost:3000/documents/upload', {
      method: 'POST',
      headers: getAuthHeaders(), // 👈 Ajoute le token JWT
      body: formData,
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: 'Erreur inconnue' }));
      throw new Error(errorData.message || "Erreur lors de l'upload");
    }

    return await res.json();
  },

  /**
   * 🔹 Récupérer tous les documents visibles (avec JWT)
   */
  getAll: async (): Promise<Document[]> => {
    const res = await fetch('http://localhost:3000/documents', {
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      if (res.status === 401) throw new Error('Session expirée, veuillez vous reconnecter');
      throw new Error('Impossible de récupérer les documents');
    }

    return (await res.json()) as Document[];
  },

  /**
   * 🔹 Récupérer un document par ID (avec JWT)
   */
  getById: async (id: string): Promise<Document> => {
    const res = await fetch(`http://localhost:3000/documents/${id}`, {
      headers: getAuthHeaders(),
    });

    if (!res.ok) throw new Error('Document non trouvé');

    return (await res.json()) as Document;
  },

  /**
   * 🔹 Télécharger un fichier (avec JWT)
   */
  downloadFile: async (id: string): Promise<Blob> => {
    const res = await fetch(`http://localhost:3000/documents/${id}/file`, {
      headers: getAuthHeaders(),
    });

    if (!res.ok) throw new Error('Impossible de télécharger le fichier');

    return await res.blob();
  },

  /**
   * 🔹 Supprimer un document (avec JWT)
   */
  delete: async (id: string): Promise<void> => {
    const res = await fetch(`http://localhost:3000/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!res.ok) throw new Error('Impossible de supprimer le document');
  },
};
