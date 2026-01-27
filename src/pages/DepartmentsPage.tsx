import React, { useEffect, useState } from 'react';
import { 
  DepartmentService, 
  Department, 
  CreateDepartmentDto, 
  UpdateDepartmentDto 
} from '@/services/department.service';
import { usersService, User } from '@/services/users.service';

export const DepartmentsPage: React.FC = () => {
  // --- États ---
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- États du Formulaire ---
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedManagerId, setSelectedManagerId] = useState<string>('');
  const [editId, setEditId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // --- Chargement des données ---
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [deptsData, usersData, meData] = await Promise.all([
        DepartmentService.getAll(),
        usersService.getUsersByCompany(),
        usersService.getMe()
      ]);
      setDepartments(deptsData);
      setUsers(usersData);
      setCurrentUser(meData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- Actions ---
  const resetForm = () => {
    setEditId(null);
    setName('');
    setDescription('');
    setSelectedManagerId('');
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Le nom du département est obligatoire');
      return;
    }

    if (!editId && (!currentUser || !currentUser.company?.id)) {
      setFormError("Erreur : Impossible de récupérer votre entreprise.");
      return;
    }

    try {
      setSubmitting(true);
      let deptId = editId;

      if (editId) {
        // 1. MISE À JOUR (Nom & Description)
        const updateDto: UpdateDepartmentDto = { name, description };
        await DepartmentService.update(editId, updateDto);

        // 🔹 GESTION DU MANAGER (Éviter l'erreur 400 si inchangé)
        const currentDept = departments.find(d => d.id === editId);
        const currentManagerId = currentDept?.manager?.id || '';

        // On n'appelle assignManager QUE si le manager sélectionné est différent de l'actuel
        if (selectedManagerId !== currentManagerId && selectedManagerId !== '') {
          await DepartmentService.assignManager(editId, selectedManagerId);
        }
      } else {
        // 2. CRÉATION
        const createDto: CreateDepartmentDto = { 
          name, 
          description, 
          companyId: currentUser!.company!.id 
        };
        const newDept = await DepartmentService.create(createDto);
        deptId = newDept.id;

        // Assignation initiale du manager si sélectionné
        if (selectedManagerId) {
          await DepartmentService.assignManager(deptId, selectedManagerId);
        }
      }

      await fetchData(); 
      resetForm();
    } catch (err: any) {
      const msg = err.message || "Une erreur est survenue";
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (dept: Department) => {
    setEditId(dept.id);
    setName(dept.name);
    setDescription(dept.description || '');
    // Pré-remplir l'ID du manager actuel
    setSelectedManagerId(dept.manager?.id || '');
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Supprimer ce département ?')) return;
    try {
      await DepartmentService.remove(id);
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Gestion des départements</h1>

      {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}

      {/* Formulaire */}
      <div className="bg-white p-4 shadow rounded mb-8 border">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          {editId ? 'Modifier le département' : 'Créer un département'}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Nom *</label>
            <input
              type="text"
              placeholder="Ex: Ressources Humaines"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Description</label>
            <input
              type="text"
              placeholder="Description du service"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Manager du département</label>
            <select
              value={selectedManagerId}
              onChange={(e) => setSelectedManagerId(e.target.value)}
              className="border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              disabled={submitting}
            >
              <option value="">-- Aucun manager --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 mt-2 flex flex-col gap-2">
            {formError && (
              <div className="bg-orange-50 text-orange-700 p-2 rounded border border-orange-200 text-sm">
                {formError}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
                disabled={submitting}
              >
                {submitting ? 'Traitement...' : editId ? 'Mettre à jour' : 'Créer'}
              </button>
              {editId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-200 px-6 py-2 rounded hover:bg-gray-300 transition-colors"
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Tableau des résultats */}
      {loading ? (
        <p className="text-center py-10 text-gray-500 italic">Chargement en cours...</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow rounded border">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="p-3 font-semibold text-gray-700">Département</th>
                <th className="p-3 font-semibold text-gray-700">Description</th>
                <th className="p-3 font-semibold text-gray-700">Manager</th>
                <th className="p-3 font-semibold text-right text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500">Aucun département enregistré.</td>
                </tr>
              ) : (
                departments.map((d) => (
                  <tr key={d.id} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="p-3 font-medium text-gray-800">{d.name}</td>
                    <td className="p-3 text-gray-600">{d.description || '-'}</td>
                    <td className="p-3">
                      {d.manager ? (
                        <span className="text-blue-700 font-medium">{d.manager.name}</span>
                      ) : (
                        <span className="text-gray-400 italic text-sm">Non assigné</span>
                      )}
                    </td>
                    <td className="p-3 text-right flex justify-end gap-3">
                      <button
                        onClick={() => handleEdit(d)}
                        className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDelete(d.id)}
                        className="text-red-600 hover:text-red-800 font-medium text-sm"
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};