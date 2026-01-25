import React, { useState } from 'react';

interface DocumentModalsProps {
  document: any;
  isPreviewOpen: boolean;
  isEditOpen: boolean;
  isConfirmOpen: boolean;
  onClose: () => void;
  onUpdate: (doc: any, data: any) => void;
  onDelete: (doc: any) => void;
}

// Composant simple pour la prévisualisation avec zoom
const PreviewModal = ({ document, onClose }: { document: any; onClose: () => void }) => {
  const [zoom, setZoom] = useState(1);
  return (
    <div className="modal">
      <h2>Prévisualisation : {document.name}</h2>
      <div style={{ transform: `scale(${zoom})`, border: "1px solid #ccc", padding: "1rem" }}>
        {document.content || "Aperçu du document"}
      </div>
      <button onClick={() => setZoom(zoom + 0.1)}>Zoom +</button>
      <button onClick={() => setZoom(zoom - 0.1)}>Zoom -</button>
      <button onClick={onClose}>Fermer</button>
    </div>
  );
};

// Modale d'édition
const EditModal = ({ document, onClose, onUpdate }: { document: any; onClose: () => void; onUpdate: (doc: any, data: any) => void }) => {
  const [newName, setNewName] = useState(document.name);

  return (
    <div className="modal">
      <h2>Édition : {document.name}</h2>
      <input value={newName} onChange={e => setNewName(e.target.value)} />
      <button onClick={() => { onUpdate(document, { name: newName }); onClose(); }}>Enregistrer</button>
      <button onClick={onClose}>Annuler</button>
    </div>
  );
};

// Modale de confirmation
const ConfirmModal = ({ document, onClose, onDelete }: { document: any; onClose: () => void; onDelete: (doc: any) => void }) => {
  return (
    <div className="modal">
      <h2>Confirmer la suppression</h2>
      <p>Voulez-vous vraiment supprimer {document.name} ?</p>
      <button onClick={() => { onDelete(document); onClose(); }}>Oui, supprimer</button>
      <button onClick={onClose}>Annuler</button>
    </div>
  );
};

const DocumentModals: React.FC<DocumentModalsProps> = ({ document, isPreviewOpen, isEditOpen, isConfirmOpen, onClose, onUpdate, onDelete }) => {
  if (!document) return null;

  return (
    <>
      {isPreviewOpen && <PreviewModal document={document} onClose={onClose} />}
      {isEditOpen && <EditModal document={document} onClose={onClose} onUpdate={onUpdate} />}
      {isConfirmOpen && <ConfirmModal document={document} onClose={onClose} onDelete={onDelete} />}
    </>
  );
};

export default DocumentModals;
