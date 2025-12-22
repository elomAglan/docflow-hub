import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  UserPlus, Edit, Trash, X, Eye, EyeOff, 
  RefreshCw, Check, AlertCircle, Search, 
  Mail, Shield, HelpCircle, AlertTriangle, Users as UsersIcon 
} from "lucide-react"; 
import { usersService, User } from "@/services/users.service";
import { profileService } from "@/services/profile.service";
import { motion, AnimatePresence } from "framer-motion";

type ToastType = "success" | "error" | "warning";
interface Toast { id: number; type: ToastType; message: string; }

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // États des Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // État du Modal de Confirmation
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'danger' | 'primary';
    onConfirm: () => void;
  }>({ isOpen: false, title: "", message: "", type: 'primary', onConfirm: () => {} });

  // État du Formulaire
  const [form, setForm] = useState({ name: "", email: "", password: "", role: 'user' as 'admin' | 'user' });
  const [showPassword, setShowPassword] = useState(false);

  // --- GESTION DES NOTIFICATIONS (TOASTS) ---
  const addToast = (type: ToastType, message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => removeToast(id), 4000);
  };
  const removeToast = (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id));

  // --- CHARGEMENT DES DONNÉES ---
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const profile = await profileService.getProfile();
      const companyId = profile.user.companyId;
      if (companyId) {
        const companyUsers = await usersService.getUsersByCompany(companyId);
        setUsers(companyUsers || []);
      }
    } catch (err: any) {
      addToast("error", "Erreur de chargement des utilisateurs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // --- ACTIONS DE SAUVEGARDE ---
  const triggerSaveConfirm = () => {
    if (!form.name.trim() || !form.email.trim()) {
      return addToast("error", "Veuillez remplir le nom et l'email.");
    }
    if (!form.email.includes("@")) {
        return addToast("error", "L'adresse email n'est pas valide.");
    }

    setConfirmConfig({
      isOpen: true,
      title: editingUserId ? "Confirmer la modification" : "Confirmer la création",
      message: `Voulez-vous enregistrer les informations pour ${form.name} ?`,
      type: 'primary',
      onConfirm: executeSave
    });
  };

 const executeSave = async () => {
  setSaving(true);
  setConfirmConfig(prev => ({ ...prev, isOpen: false }));
  
  try {
    const payload: any = { ...form };
    
    // Sécurité : Si le mot de passe est vide en mode édition, on ne l'envoie pas
    if (!payload.password.trim()) {
      delete payload.password;
    }

    if (editingUserId) {
      await usersService.updateUser(editingUserId, payload);
      addToast("success", "Utilisateur mis à jour avec succès.");
    } else {
      const profile = await profileService.getProfile();
      payload.companyId = profile.user.companyId;
      await usersService.createUser(payload);
      addToast("success", "Utilisateur créé avec succès.");
    }

    setIsModalOpen(false);
    fetchUsers();
  } catch (err: any) {
    // --- GESTION DYNAMIQUE ET ROBUSTE DES ERREURS ---
    const responseData = err.response?.data;
    const status = err.response?.status;
    
    let errorMessage = "Une erreur est survenue lors de l'enregistrement.";

    if (responseData) {
      // 1. Si NestJS renvoie un message (String ou Array)
      if (responseData.message) {
        errorMessage = Array.isArray(responseData.message) 
          ? responseData.message[0] // Premier message si c'est une erreur de validation
          : responseData.message;   // Le message direct (ex: "Cet email est déjà utilisé")
      } 
      // 2. Fallback sur l'erreur technique si message est absent
      else if (responseData.error) {
        errorMessage = responseData.error;
      }
    } else if (err.message) {
      // 3. Erreur réseau ou Axios (ex: "Network Error")
      errorMessage = err.message;
    }

    // On affiche le message réel venant du backend
    addToast("error", errorMessage);
    
    // Log pour le développeur (F12)
    console.error("Détails de l'erreur serveur:", responseData);
  } finally {
    setSaving(false);
  }
};
  // --- ACTIONS DE SUPPRESSION ---
  const triggerDeleteConfirm = (user: User) => {
    setConfirmConfig({
      isOpen: true,
      title: "Supprimer l'utilisateur",
      message: `Attention : Vous allez supprimer ${user.name}. Cette action est irréversible.`,
      type: 'danger',
      onConfirm: () => executeDelete(user.id)
    });
  };

  const executeDelete = async (id: string) => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      await usersService.deleteUser(id);
      addToast("success", "Utilisateur supprimé définitivement.");
      fetchUsers();
    } catch (err: any) {
      const serverMsg = err.response?.data?.message;
      addToast("error", serverMsg || "Impossible de supprimer cet utilisateur.");
    }
  };

  // Filtrage pour la recherche
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-2rem)] flex flex-col p-4 overflow-hidden bg-slate-50/20">
      
      {/* TOASTS (Z-INDEX 200) */}
      <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2 w-80">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div key={toast.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }}
              className={`p-4 rounded-lg shadow-xl border flex items-start gap-3 bg-white ${
                toast.type === "success" ? "border-emerald-500 text-emerald-800" :
                toast.type === "error" ? "border-rose-500 text-rose-800" : "border-amber-500 text-amber-800"
              }`}
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium flex-1">{toast.message}</p>
              <button onClick={() => removeToast(toast.id)}><X className="w-4 h-4 opacity-50" /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* HEADER FIXE */}
      <div className="flex-none mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <PageHeader title="Utilisateurs" description="Gérez les membres de votre organisation" />
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full">
                <UsersIcon className="w-3.5 h-3.5" />
                <span className="text-[11px] font-bold">{users.length} membres au total</span>
              </div>
              {searchTerm && (
                <span className="text-[11px] text-slate-400 font-medium italic">
                  — {filteredUsers.length} résultat{filteredUsers.length > 1 ? 's' : ''} trouvé{filteredUsers.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input 
                type="text" 
                placeholder="Rechercher par nom ou email..." 
                className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:border-primary w-64 bg-white transition-all shadow-sm" 
                onChange={e => setSearchTerm(e.target.value)} 
              />
            </div>
            <Button onClick={() => { setEditingUserId(null); setForm({name:"", email:"", password:"", role:"user"}); setIsModalOpen(true); }} className="gap-2 font-bold shadow-sm">
              <UserPlus className="w-4 h-4" /> Ajouter un membre
            </Button>
          </div>
        </div>
      </div>

      {/* LISTE AVEC SCROLL INTERNE */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-primary/20" />
            <p className="text-xs text-slate-400 font-medium tracking-tight">Synchronisation des membres...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-dashed border-slate-200">
             <Search className="w-10 h-10 text-slate-200 mx-auto mb-3" />
             <p className="text-slate-500 text-sm font-medium">Aucun membre ne correspond à votre recherche.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredUsers.map((user) => (
              <Card key={user.id} className="flex justify-between items-center p-3 hover:border-slate-300 transition-all bg-white group shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-400 border border-slate-100 group-hover:bg-primary/5 transition-colors uppercase">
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
                    user.role === 'admin' 
                    ? 'bg-blue-50 text-blue-600 border-blue-100' 
                    : 'bg-slate-50 text-slate-500 border-slate-100'
                  }`}>
                    {user.role}
                  </span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => { setEditingUserId(user.id); setForm({name: user.name, email: user.email, password: "", role: user.role as any}); setIsModalOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-50" onClick={() => triggerDeleteConfirm(user)}><Trash className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* MODAL D'ÉDITION */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setIsModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-white rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden">
              <div className="p-4 border-b flex justify-between items-center bg-slate-50/50 text-slate-700">
                <h2 className="font-bold">{editingUserId ? "Modifier l'accès" : "Nouvel utilisateur"}</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-slate-200 rounded-md transition-colors"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nom complet</label>
                  <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:border-primary bg-slate-50/30 transition-all" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email professionnel</label>
                  <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:border-primary bg-slate-50/30 transition-all" autoComplete="none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{editingUserId ? "Nouveau mot de passe" : "Mot de passe"}</label>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:border-primary bg-slate-50/30 transition-all font-mono" autoComplete="new-password" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                  </div>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Type de profil</label>
                    <div className="flex gap-2">
                        {['user', 'admin'].map((r) => (
                        <button key={r} onClick={() => setForm({...form, role: r as any})} className={`flex-1 py-2 text-[11px] font-black rounded-lg border-2 transition-all ${form.role === r ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}>{r.toUpperCase()}</button>
                        ))}
                    </div>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
                <Button variant="ghost" size="sm" className="font-bold text-slate-500" onClick={() => setIsModalOpen(false)}>Annuler</Button>
                <Button size="sm" className="font-bold px-6 shadow-md" onClick={triggerSaveConfirm}>Enregistrer</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL DE CONFIRMATION */}
      <AnimatePresence>
        {confirmConfig.isOpen && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))} />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 10 }} className="bg-white rounded-2xl w-full max-w-[340px] shadow-2xl relative overflow-hidden text-center p-6 border border-slate-100">
              <div className={`w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center ${confirmConfig.type === 'danger' ? 'bg-rose-50 text-rose-500' : 'bg-primary/10 text-primary'}`}>
                {confirmConfig.type === 'danger' ? <AlertTriangle className="w-7 h-7" /> : <HelpCircle className="w-7 h-7" />}
              </div>
              <h3 className="text-md font-bold text-slate-800 mb-1">{confirmConfig.title}</h3>
              <p className="text-xs text-slate-500 mb-6 px-2 leading-relaxed">{confirmConfig.message}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 rounded-xl font-bold" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))}>Annuler</Button>
                <Button 
                    size="sm"
                    disabled={saving}
                    className={`flex-1 rounded-xl font-bold shadow-lg shadow-black/5 ${confirmConfig.type === 'danger' ? 'bg-rose-500 hover:bg-rose-600' : 'bg-primary hover:bg-primary/90'}`}
                    onClick={confirmConfig.onConfirm}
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