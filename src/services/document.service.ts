export interface UploadDocumentPayload {
  files: File[];
  title: string;
  description?: string;
  tags?: string;         // Chaîne séparée par des virgules ou JSON côté backend
  userId?: string;       // Optionnel si tu veux lier au user connecté
  companyId?: string;    // Optionnel si tu veux lier à une entreprise
}

// Typage des documents récupérés depuis le backend
export interface Document {
  id: string;
  title: string;
  description?: string;
  tags?: string[];                 // Peut être vide ou undefined
  type?: string;                   // Peut être undefined
  owner?: { id: string; name: string }; // Peut être undefined si non lié
  status?: string;
  createdAt: string;
  previewUrl?: string;
}

export const documentService = {
  /**
   * Upload de documents vers le backend NestJS
   */
  upload: async (payload: UploadDocumentPayload) => {
    const formData = new FormData();

    payload.files.forEach(file => formData.append('files', file));
    formData.append('title', payload.title);
    if (payload.description) formData.append('description', payload.description);
    if (payload.tags) formData.append('tags', payload.tags);
    if (payload.userId) formData.append('userId', payload.userId);
    if (payload.companyId) formData.append('companyId', payload.companyId);

    const res = await fetch('http://localhost:3000/documents/upload', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Erreur lors de l'upload");
    }

    // Retourne les documents uploadés
    return (await res.json()) as Document[];
  },

  /**
   * Récupérer tous les documents
   */
  getAll: async (): Promise<Document[]> => {
    const res = await fetch('http://localhost:3000/documents');
    if (!res.ok) throw new Error('Impossible de récupérer les documents');
    return (await res.json()) as Document[];
  },
};
