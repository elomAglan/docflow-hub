import React, { useEffect, useState } from 'react';
import { 
  DepartmentService, 
  Department, 
} from '@/services/department.service';
import { usersService, User } from '@/services/users.service';

export const DepartmentsPage: React.FC = () => {
  // --- États principaux ---
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]); // Tous les users de l'entreprise
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- États membres du département (Volet latéral) ---
  const [selectedDeptForUsers, setSelectedDeptForUsers] = useState<Department | null>(null);
  const [deptUsers, setDeptUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userToAddId, setUserToAddId] = useState<string>(''); // Pour le select d'ajout

  // --- États du Formulaire de création/édition ---
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedManagerId, setSelectedManagerId] = useState<string>('');
  const [editId, setEditId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // --- Chargement des données initiales ---
  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptsData, usersData, meData] = await Promise.all([
        DepartmentService.getAll(),
        usersService.getUsersByCompany(),
        usersService.getMe()
      ]);
      setDepartments(deptsData);
      setAllUsers(usersData);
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

  // --- Actions Membres ---

  const handleViewUsers = async (dept: Department) => {
    setSelectedDeptForUsers(dept);
    setLoadingUsers(true);
    setUserToAddId(''); // Reset le select d'ajout
    try {
      const members = await DepartmentService.getDepartmentUsers(dept.id);
      setDeptUsers(members);
    } catch (err: any) {
      alert("Erreur lors du chargement des membres");
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAddUserToDept = async () => {
    if (!userToAddId || !selectedDeptForUsers) return;
    try {
      setLoadingUsers(true);
      const updatedUser = await DepartmentService.addUserToDepartment(selectedDeptForUsers.id, userToAddId);
      setDeptUsers(prev => [...prev, updatedUser]);
      setUserToAddId(''); // Reset select
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleRemoveUserFromDept = async (userId: string) => {
    if (!window.confirm("Retirer cet utilisateur du département ?")) return;
    try {
      await DepartmentService.removeUserFromDepartment(userId);
      setDeptUsers(prev => prev.filter(u => u.id !== userId));
    } catch (err: any) {
      alert("Erreur lors du retrait");
    }
  };

  // --- Actions Département (CRUD) ---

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
    if (!name.trim()) return setFormError('Le nom est obligatoire');

    try {
      setSubmitting(true);
      if (editId) {
        await DepartmentService.update(editId, { name, description });
        // Mise à jour manager si différent
        const currentDept = departments.find(d => d.id === editId);
        if (selectedManagerId !== (currentDept?.manager?.id || '')) {
          await DepartmentService.assignManager(editId, selectedManagerId);
        }
      } else {
        const newDept = await DepartmentService.create({ 
          name, 
          description, 
          companyId: currentUser?.company?.id || '' 
        });
        if (selectedManagerId) {
          await DepartmentService.assignManager(newDept.id, selectedManagerId);
        }
      }
      await fetchData(); 
      resetForm();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (dept: Department) => {
    setEditId(dept.id);
    setName(dept.name);
    setDescription(dept.description || '');
    setSelectedManagerId(dept.manager?.id || '');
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

  if (loading) return <div className="p-10 text-center font-medium">Chargement des données...</div>;

  return (
    <div className="p-6 relative min-h-screen bg-gray-50">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestion des Départements</h1>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      {/* --- FORMULAIRE --- */}
      <div className="bg-white p-6 shadow-sm rounded-xl mb-8 border border-gray-200">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          {editId ? '📝 Modifier le département' : '➕ Créer un nouveau département'}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-600">Nom</label>
            <input
              type="text" value={name} onChange={(e) => setName(e.target.value)}
              className="border p-2 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: Ressources Humaines" disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-600">Manager</label>
            <select
              value={selectedManagerId} onChange={(e) => setSelectedManagerId(e.target.value)}
              className="border p-2 rounded-lg outline-none bg-white focus:ring-2 focus:ring-blue-500"
              disabled={submitting}
            >
              <option value="">-- Aucun manager --</option>
              {allUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit" disabled={submitting}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-all shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Chargement...' : editId ? 'Mettre à jour' : 'Enregistrer'}
            </button>
            {editId && (
              <button type="button" onClick={resetForm} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
                Annuler
              </button>
            )}
          </div>
          {formError && <p className="text-red-500 text-xs mt-1 md:col-span-3">{formError}</p>}
        </form>
      </div>

      {/* --- TABLEAU --- */}
      <div className="overflow-hidden bg-white shadow-sm rounded-xl border border-gray-200">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="p-4 font-semibold text-gray-700">Département</th>
              <th className="p-4 font-semibold text-gray-700">Manager</th>
              <th className="p-4 text-right font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.id} className="border-b border-gray-100 hover:bg-blue-50/20 transition-colors">
                <td className="p-4">
                  <button onClick={() => handleViewUsers(d)} className="text-blue-600 font-bold hover:underline">
                    {d.name}
                  </button>
                  <p className="text-xs text-gray-400 mt-0.5">{d.description || 'Pas de description'}</p>
                </td>
                <td className="p-4">
                  {d.manager ? (
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-700">
                      {d.manager.name}
                    </span>
                  ) : <span className="text-gray-300 text-xs italic">Non défini</span>}
                </td>
                <td className="p-4 text-right space-x-3">
                  <button onClick={() => handleEdit(d)} className="text-gray-600 hover:text-blue-600 text-sm font-medium">Modifier</button>
                  <button onClick={() => handleDelete(d.id)} className="text-red-400 hover:text-red-600 text-sm font-medium">Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- VOLET LATÉRAL (Drawer) --- */}
      {selectedDeptForUsers && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity" onClick={() => setSelectedDeptForUsers(null)} />
          
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800">Membres : {selectedDeptForUsers.name}</h2>
              <button onClick={() => setSelectedDeptForUsers(null)} className="text-2xl text-gray-400 hover:text-gray-600">&times;</button>
            </div>

            {/* Formulaire d'ajout rapide dans le volet */}
            <div className="p-4 bg-blue-50/50 border-b flex gap-2">
              <select 
                className="flex-1 text-sm border rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                value={userToAddId}
                onChange={(e) => setUserToAddId(e.target.value)}
              >
                <option value="">Ajouter un collaborateur...</option>
                {allUsers
                  .filter(u => !deptUsers.some(du => du.id === u.id)) // Cache ceux déjà présents
                  .map(u => <option key={u.id} value={u.id}>{u.name}</option>)
                }
              </select>
              <button 
                onClick={handleAddUserToDept}
                disabled={!userToAddId || loadingUsers}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50"
              >
                Ajouter
              </button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {loadingUsers ? <p className="text-center text-gray-400 italic">Chargement des membres...</p> : (
                deptUsers.length === 0 ? <p className="text-center text-gray-400 italic py-10">Ce service est vide.</p> :
                deptUsers.map(user => (
                  <div key={user.id} className="flex items-center justify-between p-3 border rounded-xl hover:bg-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-xs">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-700">{user.name}</p>
                        <p className="text-[10px] text-gray-400">{user.email}</p>
                      </div>
                    </div>
                    <button onClick={() => handleRemoveUserFromDept(user.id)} className="text-[10px] text-red-500 font-bold hover:underline">RETIRER</button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};