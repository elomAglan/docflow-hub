import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  UserPlus, Edit, Trash, X, Eye, EyeOff, 
  RefreshCw, AlertCircle, Search, 
  Mail, AlertTriangle, HelpCircle
} from "lucide-react"; 
import { usersService, User } from "@/services/users.service"; 
import { rolesService, Role } from "@/services/roles.service"; // Assurez-vous que le chemin est bon
import { authService } from "@/services/authService";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner"; // J'utilise sonner comme dans votre fichier Documents pour la cohérence

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // 🔹 CORRECTION ROBUSTE : Vérification des droits (Admin OU Super Admin)
  // On récupère le rôle, on le met en majuscule pour éviter les erreurs de casse
  const currentRole = authService.getRoleName()?.toUpperCase() || "";
  const isAtLeastAdmin = currentRole === 'ADMIN' || currentRole === 'SUPER_ADMIN';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // État pour le formulaire
  const [form, setForm] = useState({ name: "", email: "", password: "", roleId: 0 });
  const [showPassword, setShowPassword] = useState(false);

  // État pour la modale de confirmation
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'danger' | 'primary';
    onConfirm: () => void;
  }>({ isOpen: false, title: "", message: "", type: 'primary', onConfirm: () => {} });

  // 🔹 Charger les données
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const currentUser = authService.getUser();
      const companyId = currentUser?.company?.id;
      
      // Récupération parallèle des utilisateurs et des rôles
      const [fetchedUsers, fetchedRoles] = await Promise.all([
        companyId ? usersService.getUsersByCompany(companyId) : Promise.resolve([]),
        rolesService.getAllRoles()
      ]);

      setUsers(fetchedUsers);
      setRoles(fetchedRoles);
    } catch (err: any) {
      toast.error("Erreur de chargement des données.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // 🔹 Gestion de l'ouverture du modal (Ajout / Edition)
  const openModal = (user?: User) => {
    if (user) {
        // Mode Édition
        setEditingUserId(user.id);
        setForm({
            name: user.name,
            email: user.email,
            password: "", // On ne remplit pas le mot de passe à l'édition
            roleId: user.role ? Number(user.role.id) : 0
        });
    } else {
        // Mode Création
        const defaultRole = roles.find(r => r.name === 'USER');
        setEditingUserId(null);
        setForm({
            name: "",
            email: "",
            password: "",
            roleId: defaultRole ? Number(defaultRole.id) : 0
        });
    }
    setIsModalOpen(true);
  };

  // 🔹 Pré-validation avant sauvegarde
  const triggerSaveConfirm = () => {
    if (!form.name.trim() || !form.email.trim()) {
        return toast.error("Nom et email requis.");
    }
    if (!editingUserId && !form.password) {
        return toast.error("Mot de passe requis pour un nouvel utilisateur.");
    }
    
    setConfirmConfig({
      isOpen: true,
      title: editingUserId ? "Confirmer la modification" : "Confirmer la création",
      message: `Enregistrer l'utilisateur ${form.name} ?`,
      type: 'primary',
      onConfirm: executeSave
    });
  };

  // 🔹 Pré-validation avant suppression
  const triggerDeleteConfirm = (user: User) => {
    setConfirmConfig({
      isOpen: true,
      title: "Supprimer l'utilisateur",
      message: `Êtes-vous sûr de vouloir supprimer ${user.name} ?`,
      type: 'danger',
      onConfirm: () => executeDelete(user.id)
    });
  };

  // 🔹 Exécution de la sauvegarde (Create / Update)
  const executeSave = async () => {
    setSaving(true);
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      const companyId = authService.getUser()?.company?.id;
      
      const payload: any = { 
        name: form.name,
        email: form.email,
        roleId: form.roleId,
        companyId: companyId
      };

      if (form.password.trim()) payload.password = form.password;

      if (editingUserId) {
        await usersService.updateUser(editingUserId, payload);
        toast.success("Utilisateur mis à jour avec succès.");
      } else {
        await usersService.createUser(payload);
        toast.success("Utilisateur créé avec succès.");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  // 🔹 Exécution de la suppression
  const executeDelete = async (id: string) => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      await usersService.deleteUser(id);
      toast.success("Utilisateur supprimé.");
      fetchData();
    } catch (err: any) {
      toast.error("Erreur lors de la suppression.");
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-2rem)] flex flex-col p-4 overflow-hidden bg-slate-50/20">
      
      {/* HEADER */}
      <div className="flex-none mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <PageHeader title="Utilisateurs" description="Gérez les membres de l'organisation" />
          <div className="flex gap-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Rechercher..." 
                className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:border-primary w-64 bg-white" 
                onChange={e => setSearchTerm(e.target.value)} 
              />
            </div>
            
            {/* 🔹 BOUTON AJOUTER : Visible pour Admin & Super Admin */}
            {isAtLeastAdmin && (
              <Button onClick={() => openModal()} className="gap-2 font-bold shadow-sm">
                <UserPlus className="w-4 h-4" /> Ajouter
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* LISTE */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-10">
        {loading ? (
          <div className="flex items-center justify-center h-40 gap-3 text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredUsers.map((user) => (
              <Card key={user.id} className="flex justify-between items-center p-3 hover:border-slate-300 transition-all bg-white shadow-sm group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-400 border border-slate-100 uppercase">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">{user.name}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Mail className="w-3 h-3" /> {user.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border uppercase font-black tracking-tighter ${
                    user.role?.name === 'ADMIN' || user.role?.name === 'SUPER_ADMIN'
                    ? 'bg-blue-50 text-blue-600 border-blue-100' 
                    : 'bg-slate-50 text-slate-500 border-slate-100'
                  }`}>
                    {user.role?.name || 'USER'}
                  </span>
                  
                  {/* 🔹 ACTIONS : Visible pour Admin & Super Admin */}
                  {isAtLeastAdmin && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" 
                        onClick={() => openModal(user)}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      
                      {/* Protection : On ne peut pas se supprimer soi-même, ni supprimer un Super Admin si on est juste Admin */}
                      {user.role?.name !== 'SUPER_ADMIN' && user.id !== authService.getUser()?.id && (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-50" 
                          onClick={() => triggerDeleteConfirm(user)}>
                          <Trash className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* MODAL ÉDITION / CRÉATION */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setIsModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-white rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden">
              <div className="p-4 border-b flex justify-between items-center bg-slate-50/50">
                <h2 className="font-bold">{editingUserId ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</h2>
                <button onClick={() => setIsModalOpen(false)}><X className="w-4 h-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Nom complet</label>
                  <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:border-primary" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:border-primary" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">{editingUserId ? "Nouveau mot de passe (optionnel)" : "Mot de passe"}</label>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:border-primary" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                  </div>
                </div>
                
                {/* 🔹 SÉLECTION DU RÔLE */}
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Rôle assigné</label>
                    <div className="flex gap-2">
                        {/* On filtre SUPER_ADMIN pour qu'il ne soit pas assignable facilement */}
                        {roles.filter(r => r.name !== 'SUPER_ADMIN').map((r) => (
                        <button 
                            key={r.id} 
                            type="button"
                            onClick={() => setForm({...form, roleId: Number(r.id)})} 
                            className={`flex-1 py-2 text-[11px] font-black rounded-lg border-2 transition-all ${form.roleId === Number(r.id) ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}
                        >
                            {r.name}
                        </button>
                        ))}
                    </div>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Annuler</Button>
                <Button onClick={triggerSaveConfirm} disabled={saving}>
                  {saving ? "Chargement..." : editingUserId ? "Mettre à jour" : "Créer l'utilisateur"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL CONFIRMATION */}
      <AnimatePresence>
        {confirmConfig.isOpen && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))} />
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-2xl w-full max-w-[340px] shadow-2xl relative p-6 text-center">
              <div className={`w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center ${confirmConfig.type === 'danger' ? 'bg-rose-50 text-rose-500' : 'bg-primary/10 text-primary'}`}>
                {confirmConfig.type === 'danger' ? <AlertTriangle className="w-7 h-7" /> : <HelpCircle className="w-7 h-7" />}
              </div>
              <h3 className="text-md font-bold mb-1">{confirmConfig.title}</h3>
              <p className="text-xs text-slate-500 mb-6">{confirmConfig.message}</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))}>Non</Button>
                <Button 
                    className={`flex-1 ${confirmConfig.type === 'danger' ? 'bg-rose-500 hover:bg-rose-600' : 'bg-primary hover:bg-primary/90'}`}
                    onClick={confirmConfig.onConfirm}
                    disabled={saving}
                >
                  {saving ? "..." : "Confirmer"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}