import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge"; 
import { 
  UserPlus, Search, MoreHorizontal, // 🔹 Icône pour le menu
  Mail, ShieldCheck, ShieldAlert, 
  Lock, Unlock, Pencil, Trash2, Ban, CheckCircle, X,
  RefreshCw, AlertTriangle, HelpCircle, Eye, EyeOff
} from "lucide-react"; 
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"; // 🔹 Assurez-vous d'avoir ces composants (Shadcn UI)
import { usersService, User } from "@/services/users.service"; 
import { rolesService, Role } from "@/services/roles.service";
import { authService } from "@/services/authService";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const currentRole = authService.getRoleName()?.toUpperCase() || "";
  const isAtLeastAdmin = currentRole === 'ADMIN' || currentRole === 'SUPER_ADMIN';
  const currentUserId = authService.getUser()?.id;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ name: "", email: "", password: "", roleId: 0, hasPrivateSpaceAccess: false });
  const [showPassword, setShowPassword] = useState(false);

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'danger' | 'primary' | 'warning' | 'success';
    actionType?: 'delete' | 'toggleStatus' | 'togglePrivate' | 'save';
    data?: any;
  }>({ isOpen: false, title: "", message: "", type: 'primary' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const currentUser = authService.getUser();
      const companyId = currentUser?.company?.id;
      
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

  const openModal = (user?: User) => {
    if (user) {
        setEditingUserId(user.id);
        setForm({
            name: user.name,
            email: user.email,
            password: "",
            roleId: user.role ? Number(user.role.id) : 0,
            hasPrivateSpaceAccess: user.hasPrivateSpaceAccess || false
        });
    } else {
        const defaultRole = roles.find(r => r.name === 'USER');
        setEditingUserId(null);
        setForm({
            name: "",
            email: "",
            password: "",
            roleId: defaultRole ? Number(defaultRole.id) : 0,
            hasPrivateSpaceAccess: false
        });
    }
    setIsModalOpen(true);
  };

  const handleConfirmAction = () => {
    if (confirmConfig.actionType === 'delete') executeDelete(confirmConfig.data);
    else if (confirmConfig.actionType === 'toggleStatus') executeToggleStatus(confirmConfig.data);
    else if (confirmConfig.actionType === 'togglePrivate') executeTogglePrivate(confirmConfig.data);
    else if (confirmConfig.actionType === 'save') executeSave();
  };

  const triggerTogglePrivate = (user: User) => {
    const willHaveAccess = !user.hasPrivateSpaceAccess;
    setConfirmConfig({
      isOpen: true,
      title: willHaveAccess ? "Activer l'Espace Privé" : "Bloquer l'Espace Privé",
      message: willHaveAccess 
        ? `L'utilisateur ${user.name} pourra stocker des documents personnels.` 
        : `L'accès de ${user.name} sera coupé.`,
      type: willHaveAccess ? 'primary' : 'warning',
      actionType: 'togglePrivate',
      data: user
    });
  };

  const executeTogglePrivate = async (user: User) => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    const previousUsers = [...users];
    
    // Optimistic UI update
    setUsers(current => current.map(u => u.id === user.id ? { ...u, hasPrivateSpaceAccess: !u.hasPrivateSpaceAccess } : u));

    try {
      await usersService.updateUser(user.id, { hasPrivateSpaceAccess: !user.hasPrivateSpaceAccess });
      toast.success("Droits mis à jour.");
    } catch (err: any) {
      setUsers(previousUsers);
      toast.error("Échec de la mise à jour.");
    }
  };

  const executeSave = async () => {
    setSaving(true);
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      const companyId = authService.getUser()?.company?.id;
      const payload: any = { 
        name: form.name, 
        email: form.email, 
        roleId: form.roleId, 
        companyId: companyId,
        hasPrivateSpaceAccess: form.hasPrivateSpaceAccess
      };
      if (form.password.trim()) payload.password = form.password;

      if (editingUserId) {
        await usersService.updateUser(editingUserId, payload);
        toast.success("Utilisateur mis à jour.");
      } else {
        await usersService.createUser(payload);
        toast.success("Utilisateur créé.");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  const executeToggleStatus = async (user: User) => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      await usersService.updateUser(user.id, { isActive: !user.isActive });
      toast.success(`Utilisateur ${!user.isActive ? 'réactivé' : 'désactivé'}.`);
      fetchData();
    } catch (err) { toast.error("Erreur statut."); }
  };

  const executeDelete = async (id: string) => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      await usersService.deleteUser(id);
      toast.success("Supprimé.");
      fetchData();
    } catch (err) { toast.error("Erreur suppression."); }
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
          <PageHeader title="Utilisateurs" description="Gestion des membres et des accès" />
          <div className="flex gap-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" placeholder="Rechercher..." 
                className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:border-primary w-64 bg-white transition-all focus:w-72" 
                onChange={e => setSearchTerm(e.target.value)} 
              />
            </div>
            {isAtLeastAdmin && (
              <Button onClick={() => openModal()} className="gap-2 font-bold shadow-sm">
                <UserPlus className="w-4 h-4" /> Nouveau
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* LISTE UTILISATEURS */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-10">
        {loading ? (
          <div className="flex items-center justify-center h-40 gap-3 text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredUsers.map((user) => (
              <Card key={user.id} className={`flex justify-between items-center p-4 hover:border-slate-300 transition-all shadow-sm ${!user.isActive ? 'bg-slate-50 opacity-70' : 'bg-white'}`}>
                
                {/* INFO UTILISATEUR */}
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 border border-slate-200 uppercase text-lg">
                        {user.name.charAt(0)}
                    </div>
                    <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-[3px] border-white ${user.isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                        <p className={`font-bold text-sm ${!user.isActive ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                            {user.name}
                        </p>
                        <Badge variant="outline" className="text-[10px] px-2 py-0 h-5 border-slate-200 text-slate-500">
                            {user.role?.name || 'USER'}
                        </Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {user.email}</span>
                      {user.hasPrivateSpaceAccess ? (
                        <span className="flex items-center gap-1 text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" /> Espace Privé
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-slate-400 px-2 py-0.5">
                          <ShieldAlert className="w-3 h-3" /> Pas d'espace privé
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 🔹 ACTIONS (MENU DÉROULANT) : BEAUCOUP PLUS PROPRE */}
                {isAtLeastAdmin && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-700">
                                <MoreHorizontal className="w-5 h-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Actions pour {user.name}</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            
                            <DropdownMenuItem onClick={() => openModal(user)} className="cursor-pointer">
                                <Pencil className="w-4 h-4 mr-2" /> Modifier
                            </DropdownMenuItem>

                            {/* Option Espace Privé */}
                            {user.role?.name !== 'SUPER_ADMIN' && (
                                <DropdownMenuItem onClick={() => triggerTogglePrivate(user)} className="cursor-pointer">
                                    {user.hasPrivateSpaceAccess ? (
                                        <> <Lock className="w-4 h-4 mr-2 text-orange-500" /> <span className="text-orange-600">Bloquer Espace Privé</span> </>
                                    ) : (
                                        <> <Unlock className="w-4 h-4 mr-2 text-emerald-500" /> <span className="text-emerald-600">Activer Espace Privé</span> </>
                                    )}
                                </DropdownMenuItem>
                            )}

                            {/* Option Désactiver/Activer */}
                            {user.role?.name !== 'SUPER_ADMIN' && user.id !== currentUserId && (
                                <DropdownMenuItem onClick={() => executeToggleStatus(user)} className="cursor-pointer">
                                    {user.isActive ? (
                                        <> <Ban className="w-4 h-4 mr-2 text-rose-500" /> Désactiver le compte </>
                                    ) : (
                                        <> <CheckCircle className="w-4 h-4 mr-2 text-emerald-500" /> Réactiver le compte </>
                                    )}
                                </DropdownMenuItem>
                            )}
                            
                            {/* Option Supprimer */}
                            {user.role?.name !== 'SUPER_ADMIN' && user.id !== currentUserId && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                        onClick={() => { setConfirmConfig({ isOpen: true, title: "Supprimer ?", message: "Cette action est irréversible.", type: 'danger', actionType: 'delete', data: user.id }) }} 
                                        className="text-rose-600 focus:text-rose-700 focus:bg-rose-50 cursor-pointer"
                                    >
                                        <Trash2 className="w-4 h-4 mr-2" /> Supprimer définitivement
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* MODAL MODIFICATION / CREATION */}
      <AnimatePresence>
        {isModalOpen && (
             <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
               <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setIsModalOpen(false)} />
               <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-white rounded-xl w-full max-w-md shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
                 
                 <div className="p-4 border-b flex justify-between items-center bg-slate-50/50 text-slate-800">
                   <h2 className="font-bold">{editingUserId ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</h2>
                   <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-400 hover:text-slate-600" /></button>
                 </div>

                 <div className="p-5 space-y-4 overflow-y-auto">
                   
                   {/* Nom et Email */}
                   <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-500 uppercase">Nom complet</label>
                            <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border rounded-md text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all" placeholder="Ex: Jean Dupont" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-500 uppercase">Email professionnel</label>
                            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full px-3 py-2 border rounded-md text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all" placeholder="jean@entreprise.com" />
                        </div>
                   </div>

                   {/* 🔹 SELECTEUR DE RÔLE : LISTE DÉROULANTE */}
                   <div className="space-y-1.5">
                       <label className="text-xs font-bold text-slate-500 uppercase">Rôle assigné</label>
                       <select 
                            className="w-full px-3 py-2 border rounded-md text-sm bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                            value={form.roleId}
                            onChange={(e) => setForm({...form, roleId: Number(e.target.value)})}
                       >
                           {roles.filter(r => r.name !== 'SUPER_ADMIN').map((r) => (
                               <option key={r.id} value={r.id}>
                                   {r.name} - {r.description ? (r.description.length > 30 ? r.description.substring(0,30)+'...' : r.description) : 'Standard'}
                               </option>
                           ))}
                       </select>
                       <p className="text-[10px] text-slate-400">Le rôle détermine les permissions globales de l'utilisateur.</p>
                   </div>

                   {/* TOGGLE ESPACE PRIVÉ */}
                   <div className="flex items-center justify-between p-3 border rounded-lg bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setForm({...form, hasPrivateSpaceAccess: !form.hasPrivateSpaceAccess})}>
                      <div className="flex gap-3 items-center">
                        <div className={`p-2 rounded-full ${form.hasPrivateSpaceAccess ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-400'}`}>
                            {form.hasPrivateSpaceAccess ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-700">Accès Espace Privé</p>
                            <p className="text-[10px] text-slate-500">Autorise le stockage de documents personnels</p>
                        </div>
                      </div>
                      <div className={`w-11 h-6 rounded-full transition-colors relative ${form.hasPrivateSpaceAccess ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${form.hasPrivateSpaceAccess ? 'left-6' : 'left-1'}`} />
                      </div>
                   </div>

                   {/* Mot de passe */}
                   <div className="space-y-1.5 pt-2 border-t border-slate-100">
                     <label className="text-xs font-bold text-slate-500 uppercase">{editingUserId ? "Nouveau mot de passe (Optionnel)" : "Mot de passe initial"}</label>
                     <div className="relative">
                       <input type={showPassword ? "text" : "password"} value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full px-3 py-2 border rounded-md text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" placeholder={editingUserId ? "Laisser vide pour ne pas changer" : "••••••••"} />
                       <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition-colors">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                     </div>
                   </div>

                 </div>

                 <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
                   <Button variant="outline" onClick={() => setIsModalOpen(false)}>Annuler</Button>
                   <Button onClick={executeSave} disabled={saving} className="bg-slate-900 hover:bg-slate-800 text-white">
                        {saving ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : null}
                        {editingUserId ? "Enregistrer les modifications" : "Créer l'utilisateur"}
                   </Button>
                 </div>
               </motion.div>
             </div>
        )}
      </AnimatePresence>

      {/* MODAL DE CONFIRMATION (Générique) */}
      <AnimatePresence>
        {confirmConfig.isOpen && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-xl w-full max-w-sm shadow-2xl relative p-6 text-center">
              <div className={`w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center ${confirmConfig.type === 'danger' ? 'bg-rose-50 text-rose-500' : confirmConfig.type === 'warning' ? 'bg-orange-50 text-orange-500' : 'bg-blue-50 text-blue-500'}`}>
                {confirmConfig.type === 'danger' ? <AlertTriangle className="w-6 h-6" /> : confirmConfig.type === 'warning' ? <Ban className="w-6 h-6" /> : <HelpCircle className="w-6 h-6" />}
              </div>
              <h3 className="text-lg font-bold mb-2 text-slate-800">{confirmConfig.title}</h3>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">{confirmConfig.message}</p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))}>Annuler</Button>
                <Button className={`${confirmConfig.type === 'danger' ? 'bg-rose-500 hover:bg-rose-600' : confirmConfig.type === 'warning' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                    onClick={handleConfirmAction}>
                  Confirmer
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}