import { Document, AuditEvent } from '@/store/documentStore';

export const mockDocuments: Document[] = [
  {
    id: 'doc_1',
    title: 'Rapport Q4 2024',
    type: 'pdf',
    size: 2458960,
    tags: ['finance', 'rapport', 'Q4'],
    owner: {
      id: 'user_1',
      name: 'Elom Agbéko',
      email: 'elom@example.com',
    },
    createdAt: '2024-12-01T10:30:00Z',
    updatedAt: '2024-12-03T08:00:00Z',
    previewUrl: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=400',
    status: 'active',
    category: 'Rapports',
    description: 'Analyse financière du 4e trimestre',
  },
  {
    id: 'doc_2',
    title: 'Contrat Client ABC',
    type: 'docx',
    size: 1024000,
    tags: ['contrat', 'juridique'],
    owner: {
      id: 'user_2',
      name: 'Marie Dupont',
      email: 'marie@example.com',
    },
    createdAt: '2024-11-28T14:20:00Z',
    updatedAt: '2024-11-30T16:45:00Z',
    previewUrl: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400',
    status: 'active',
    category: 'Contrats',
  },
  {
    id: 'doc_3',
    title: 'Budget 2025',
    type: 'xlsx',
    size: 512000,
    tags: ['finance', 'budget'],
    owner: {
      id: 'user_1',
      name: 'Elom Agbéko',
      email: 'elom@example.com',
    },
    createdAt: '2024-11-25T09:15:00Z',
    updatedAt: '2024-12-02T11:30:00Z',
    previewUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400',
    status: 'active',
    category: 'Finance',
  },
  {
    id: 'doc_4',
    title: 'Présentation Produit',
    type: 'pdf',
    size: 3145728,
    tags: ['marketing', 'produit'],
    owner: {
      id: 'user_3',
      name: 'Jean Martin',
      email: 'jean@example.com',
    },
    createdAt: '2024-11-20T13:00:00Z',
    updatedAt: '2024-11-22T15:20:00Z',
    previewUrl: 'https://images.unsplash.com/photo-1557426272-fc759fdf7a8d?w=400',
    status: 'active',
    category: 'Marketing',
  },
  {
    id: 'doc_5',
    title: 'Facture #12345',
    type: 'pdf',
    size: 204800,
    tags: ['facture', 'comptabilité'],
    owner: {
      id: 'user_2',
      name: 'Marie Dupont',
      email: 'marie@example.com',
    },
    createdAt: '2024-12-01T08:30:00Z',
    updatedAt: '2024-12-01T08:30:00Z',
    previewUrl: 'https://images.unsplash.com/photo-1554224154-22dec7ec8818?w=400',
    status: 'active',
    category: 'Comptabilité',
  },
];

export const mockAuditEvents: AuditEvent[] = [
  {
    id: 'evt_1',
    timestamp: '2024-12-03T08:00:00Z',
    actor: {
      id: 'user_2',
      name: 'Marie Dupont',
    },
    action: 'DOWNLOAD',
    details: 'Downloaded PDF version',
    meta: {
      ip: '41.77.123.45',
      userAgent: 'Chrome/120.0',
    },
  },
  {
    id: 'evt_2',
    timestamp: '2024-12-02T15:30:00Z',
    actor: {
      id: 'user_1',
      name: 'Elom Agbéko',
    },
    action: 'EDIT',
    details: 'Updated document metadata',
    meta: {
      ip: '41.77.123.46',
      userAgent: 'Firefox/119.0',
    },
  },
  {
    id: 'evt_3',
    timestamp: '2024-12-01T10:30:00Z',
    actor: {
      id: 'user_1',
      name: 'Elom Agbéko',
    },
    action: 'UPLOAD',
    details: 'Uploaded new document',
    meta: {
      ip: '41.77.123.46',
      userAgent: 'Firefox/119.0',
    },
  },
];

export const mockStats = {
  totalDocuments: 1250,
  recentUploads: 42,
  storageUsed: 15.6, // GB
  activeUsers: 28,
};
