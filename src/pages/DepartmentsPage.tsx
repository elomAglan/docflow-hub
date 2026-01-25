import React, { useEffect, useState } from 'react';
import { DepartmentService, Department, CreateDepartmentDto, UpdateDepartmentDto } from '@/services/department.service';
import { companiesService } from '@/services/companies.service';

export const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [companyId, setCompanyId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 🔹 Récupérer la company de l'utilisateur connecté
  const loadMyCompany = async () => {
    try {
      const company = await companiesService.getMyCompany();
      setCompanyId(company.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 🔹 Charger les départements de cette company
  const loadDepartments = async () => {
    if (!companyId) return;
    try {
      setLoading(true);
      const data = await DepartmentService.getAll(companyId);
      setDepartments(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyCompany();
  }, []);

  useEffect(() => {
    if (companyId) loadDepartments();
  }, [companyId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Le nom du département est obligatoire');
      return;
    }

    try {
      setSubmitting(true);

      if (editId) {
        const updateDto: UpdateDepartmentDto = { name, description };
        await DepartmentService.update(editId, updateDto);
        setEditId(null);
      } else {
        const createDto: CreateDepartmentDto = { name, description, companyId };
        await DepartmentService.create(createDto);
      }

      setName('');
      setDescription('');
      await loadDepartments();
    } catch (err: any) {
      const msg = Array.isArray(err.message) ? err.message.join(', ') : err.message;
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (dept: Department) => {
    setEditId(dept.id);
    setName(dept.name);
    setDescription(dept.description || '');
    setFormError(null);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Confirmer la suppression ?')) return;

    try {
      await DepartmentService.remove(id);
      await loadDepartments();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Gestion des départements</h1>

      {error && <div className="text-red-600 mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="mb-6 flex flex-col gap-2 max-w-md">
        <input
          type="text"
          placeholder="Nom du département *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border p-2"
          disabled={submitting}
        />

        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border p-2"
          disabled={submitting}
        />

        {formError && <p className="text-red-500">{formError}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-blue-500 text-white px-4 py-2 rounded"
            disabled={submitting}
          >
            {editId ? (submitting ? 'Modification...' : 'Modifier') : (submitting ? 'Création...' : 'Ajouter')}
          </button>
          {editId && (
            <button
              type="button"
              className="border px-4 py-2 rounded"
              onClick={() => {
                setEditId(null);
                setName('');
                setDescription('');
                setFormError(null);
              }}
              disabled={submitting}
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p>Chargement...</p>
      ) : (
        <table className="w-full border">
          <thead>
            <tr className="bg-gray-200">
              <th className="border px-2 py-1">Nom</th>
              <th className="border px-2 py-1">Description</th>
              <th className="border px-2 py-1">Créé le</th>
              <th className="border px-2 py-1">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.id}>
                <td className="border px-2 py-1">{d.name}</td>
                <td className="border px-2 py-1">{d.description || '-'}</td>
                <td className="border px-2 py-1">{new Date(d.createdAt).toLocaleString()}</td>
                <td className="border px-2 py-1 flex gap-2">
                  <button
                    onClick={() => handleEdit(d)}
                    className="text-blue-500"
                    disabled={submitting}
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(d.id)}
                    className="text-red-500"
                    disabled={submitting}
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
