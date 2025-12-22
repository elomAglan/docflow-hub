import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UserPlus, Edit, Trash, X, Eye, EyeOff, RefreshCw, Copy, Check, AlertCircle } from "lucide-react"; 
import { usersService, User } from "@/services/users.service";
import { profileService } from "@/services/profile.service";
import { motion, AnimatePresence } from "framer-motion";

type ToastType = "success" | "error" | "warning";
interface Toast { id: number; type: ToastType; message: string; }

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState<'admin' | 'user'>('user');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const addToast = (type: ToastType, message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const profile = await profileService.getProfile();
      const companyId = profile.user.companyId;
      if (!companyId) throw new Error("ID entreprise introuvable.");
      const companyUsers = await usersService.getUsersByCompany(companyId);
      setUsers(companyUsers || []);
    } catch (err: any) {
      addToast("error", "Erreur de chargement des utilisateurs.");
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePassword = () => {
    const newPass = Math.random().toString(36).slice(-10);
    setUserPassword(newPass);
    setShowPassword(true);
    setCopied(false);
    addToast("warning", "Nouveau mot de passe généré.");
  };

  const handleCopyPassword = () => {
    if (!userPassword) return;
    navigator.clipboard.writeText(userPassword);
    setCopied(true);
    addToast("success", "Copié !");
    setTimeout(() => setCopied(false), 2000);
  };

  const openCreateModal = () => {
    setEditingUserId(null);
    setUserName("");
    setUserEmail("");
    setUserPassword(""); 
    setUserRole("user");
    setIsModalOpen(true);
  };

  const handleEditClick = (user: User) => {
    setEditingUserId(user.id);
    setUserName(user.name);
    setUserEmail(user.email);
    setUserRole(user.role as 'admin' | 'user');
    setUserPassword(""); 
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!userName.trim() || !userEmail.trim()) {
      addToast("error", "Nom et email obligatoires.");
      return;
    }

    setSaving(true);
    try {
      const payload: any = { name: userName, email: userEmail, role: userRole };
      if (userPassword.trim()) payload.password = userPassword;

      if (editingUserId) {
        await usersService.updateUser(editingUserId, payload);
        addToast("success", "Utilisateur mis à jour.");
      } else {
        const profile = await profileService.getProfile();
        payload.companyId = profile.user.companyId;
        await usersService.createUser(payload);
        addToast("success", "Utilisateur créé.");
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      // --- LOGIQUE DE DÉTECTION D'EMAIL EXISTANT ---
      const serverMsg = err.response?.data?.message || err.message || "";
      
      if (serverMsg.includes("already exists") || serverMsg.includes("email_1 dup key") || err.response?.status === 409) {
        addToast("error", "Cette adresse email est déjà utilisée.");
      } else {
        addToast("error", "Erreur : " + serverMsg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`Supprimer ${user.name} ?`)) return;
    try {
      await usersService.deleteUser(user.id);
      addToast("success", "Utilisateur supprimé.");
      fetchUsers();
    } catch (err: any) {
      addToast("error", "Échec de la suppression.");
    }
  };

  return (
    <div className="p-6 space-y-6 relative">
      
      {/* Toasts */}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }}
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

      <PageHeader
        title="Utilisateurs"
        description="Gestion des accès de votre équipe"
        actions={
          <Button className="gap-2" onClick={openCreateModal}>
            <UserPlus className="w-4 h-4" /> Inviter
          </Button>
        }
      />

      {loading ? (
        <div className="flex justify-center py-20"><RefreshCw className="w-8 h-8 animate-spin text-primary/20" /></div>
      ) : (
        <div className="grid gap-4">
          {users.map((user) => (
            <Card key={user.id} className="flex justify-between items-center p-4 shadow-sm">
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-slate-500">{user.email}</p>
                <span className={`text-[10px] px-2 py-0.5 rounded mt-1 inline-block uppercase font-bold ${user.role === 'admin' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{user.role}</span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => handleEditClick(user)}><Edit className="w-4 h-4" /></Button>
                <Button variant="destructive" size="sm" onClick={() => handleDeleteUser(user)}><Trash className="w-4 h-4" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white p-6 rounded-xl w-full max-w-md space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">{editingUserId ? "Modifier" : "Créer"} l'utilisateur</h2>
            
            <div className="space-y-4">
              <div className="grid gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Nom</label>
                <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} className="w-full border p-2 rounded-lg outline-none focus:border-primary" />
              </div>

              <div className="grid gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
                <input type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} className="w-full border p-2 rounded-lg outline-none focus:border-primary" />
              </div>

              <div className="grid gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase">{editingUserId ? "Changer le mot de passe (facultatif)" : "Mot de passe"}</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input type={showPassword ? "text" : "password"} value={userPassword} onChange={(e) => setUserPassword(e.target.value)} className="w-full border p-2 rounded-lg outline-none focus:border-primary" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                  </div>
                  <Button variant="outline" size="icon" onClick={handleCopyPassword} disabled={!userPassword}>{copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}</Button>
                  <Button variant="outline" size="icon" onClick={handleGeneratePassword}><RefreshCw className="w-4 h-4" /></Button>
                </div>
              </div>

              <div className="grid gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Rôle</label>
                <select value={userRole} onChange={(e) => setUserRole(e.target.value as any)} className="w-full border p-2 rounded-lg bg-white outline-none">
                  <option value="user">Utilisateur</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Annuler</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}