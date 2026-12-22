import { useEffect, useState, useCallback, useMemo } from "react";
import type { CreateUserPayload, UpdateUserPayload } from '@/services/users.service';
import { getErrorMessage } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge"; 
import { 
  UserPlus, Search, MoreHorizontal, 
  Mail, ShieldCheck, Building2,
  Pencil, Trash2, Ban, X,
  RefreshCw, AlertTriangle, Eye, EyeOff
} from "lucide-react"; 
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usersService, User } from "@/services/users.service"; 
import { rolesService, Role } from "@/services/roles.service";
import { DepartmentService, Department } from "@/services/department.service";
import { authService } from "@/services/authService";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function Users() {
  // --- États ---
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]); 
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ 
    name: "", 
    email: "", 
    password: "", 
    roleId: 0, 
    departmentId: "", 
    hasPrivateSpaceAccess: false 
  });

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'danger' | 'primary' | 'warning' | 'success';
    actionType?: 'delete' | 'toggleStatus' | 'togglePrivate';
    data?: User | string;
  }>({ isOpen: false, title: "", message: "", type: 'primary' });

  // --- Auth & Permissions ---
  const currentUserData = authService.getUser();
  const currentUserId = currentUserData?.id;
  const currentRole = useMemo(() => authService.getRoleName()?.toUpperCase() || "", []);
  
  // Extension des permissions au rôle MANAGER
  const canManageUsers = useMemo(() => 
    ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentRole), 
    [currentRole]
  );

  /* ======================================================
      CHARGEMENT DES DONNÉES
  ====================================================== */
  const fetchData = useCallback(async () => {
    const companyId = currentUserData?.company?.id;
    if (!companyId) return;

    setLoading(true);
    try {
      const [fetchedUsers, fetchedRoles, fetchedDepts] = await Promise.all([
        usersService.getUsersByCompany(companyId),
        rolesService.getAllRoles(),
        DepartmentService.getAll()
      ]);

      setUsers(fetchedUsers);
      setRoles(fetchedRoles);
      setDepartments(fetchedDepts);
    } catch (err) {
      toast.error("Erreur de chargement des données.");
    } finally {
      setLoading(false);
    }
  }, [currentUserData?.company?.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ======================================================
      ACTIONS COMPTE
  ====================================================== */
  const executeAction = async (type: string, data: User | string | undefined) => {
    if (!data) return;
    const user = typeof data === 'string' ? null : data;
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    try {
      switch (type) {
        case 'delete':
        {
          const userId = typeof data === 'string' ? data : data.id;
          await usersService.deleteUser(userId);
          setUsers(prev => prev.filter(u => u.id !== userId));
        }
          toast.success("Utilisateur supprimé");
          break;
        case 'toggleStatus':
          if (!user) break;
          await usersService.updateUser(user.id, { isActive: !user.isActive });
          setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: !u.isActive } : u));
          toast.success(`Compte ${!user.isActive ? 'activé' : 'désactivé'}`);
          break;
        case 'togglePrivate':
          if (!user) break;
          await usersService.updateUser(user.id, { hasPrivateSpaceAccess: !user.hasPrivateSpaceAccess });
          setUsers(prev => prev.map(u => u.id === user.id ? { ...u, hasPrivateSpaceAccess: !u.hasPrivateSpaceAccess } : u));
          toast.success("Droits d'espace privé mis à jour.");
          break;
      }
    } catch (err) {
      toast.error("Une erreur est survenue lors de l'action.");
    }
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

  /* ======================================================
      GESTION FORMULAIRE
  ====================================================== */
  const openModal = (user?: User) => {
    setShowPassword(false);
    if (user) {
      setEditingUserId(user.id);
      setForm({
        name: user.name,
        email: user.email,
        password: "",
        roleId: user.role ? Number(user.role.id) : 0,
        departmentId: user.department?.id || "",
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
        departmentId: "",
        hasPrivateSpaceAccess: false
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.roleId) {
      return toast.error("Veuillez remplir les champs obligatoires");
    }

    setSaving(true);
    try {
      const companyId = currentUserData?.company?.id;
      const payload: CreateUserPayload & UpdateUserPayload = { 
        ...form,
        name: form.name.trim(), 
        email: form.email.toLowerCase().trim(), 
        companyId,
        departmentId: form.departmentId || null,
      };
      
      if (!form.password.trim()) delete payload.password;

      if (editingUserId) {
        await usersService.updateUser(editingUserId, payload);
        toast.success("Utilisateur mis à jour.");
      } else {
        await usersService.createUser(payload);
        toast.success("Utilisateur créé.");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, "Erreur lors de l'enregistrement."));
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = useMemo(() => 
    users.filter(u => 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
    ), [users, searchTerm]
  );

  return (
    <div className="h-[calc(100vh-2rem)] flex flex-col p-4 overflow-hidden bg-slate-50/20">
      {/* HEADER */}
      <header className="flex-none mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <PageHeader title="Utilisateurs" description="Gestion des membres de l'entreprise" />
          <div className="flex gap-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" placeholder="Rechercher..." 
                className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:border-primary w-64 bg-white transition-all shadow-sm" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)} 
              />
            </div>
            {canManageUsers && (
<Button 
  onClick={() => openModal()} 
  className="bg-slate-900 hover:bg-black text-white rounded-xl h-11 px-6 font-bold uppercase text-[11px] tracking-widest shadow-lg shadow-slate-200 transition-all active:scale-95 gap-2"
>
  <UserPlus className="w-4 h-4" /> 
  Nouveau
</Button>
            )}
          </div>
        </div>
      </header>

      {/* LISTE */}
      <main className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-10">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mr-3" /> Chargement...
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredUsers.map((user) => (
              <Card key={user.id} className={`flex justify-between items-center p-4 hover:border-slate-300 transition-all shadow-sm ${!user.isActive ? 'bg-slate-50 opacity-70' : 'bg-white'}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 border border-slate-200 uppercase text-lg">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className={`font-bold text-sm ${!user.isActive ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                        {user.name}
                      </p>
                      <Badge variant="outline" className="text-[10px] px-2 py-0 h-5 border-slate-200 text-slate-500">
                        {user.role?.name}
                      </Badge>
                      {user.department && (
                        <Badge className="text-[10px] px-2 py-0 h-5 bg-blue-50 text-blue-600 border-none">
                          {user.department.name}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {user.email}</span>
                      {user.hasPrivateSpaceAccess && (
                        <span className="flex items-center gap-1 text-emerald-600 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" /> Espace Privé
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {canManageUsers && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-600">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onClick={() => openModal(user)} className="cursor-pointer">
                        <Pencil className="w-4 h-4 mr-2" /> Modifier
                      </DropdownMenuItem>

                      {user.role?.name !== 'SUPER_ADMIN' && (
                        <DropdownMenuItem onClick={() => triggerTogglePrivate(user)} className="cursor-pointer">
                          <ShieldCheck className="w-4 h-4 mr-2" /> {user.hasPrivateSpaceAccess ? "Bloquer" : "Activer"} Espace Privé
                        </DropdownMenuItem>
                      )}

                      {user.id !== currentUserId && (
                        <DropdownMenuItem 
                          onClick={() => setConfirmConfig({ 
                            isOpen: true, 
                            title: "Changer statut ?", 
                            message: "Voulez-vous modifier l'accès de cet utilisateur ?", 
                            type: 'warning', 
                            actionType: 'toggleStatus', 
                            data: user 
                          })} 
                          className="cursor-pointer"
                        >
                          <Ban className="w-4 h-4 mr-2" /> {user.isActive ? "Désactiver" : "Activer"} le compte
                        </DropdownMenuItem>
                      )}

                      {user.role?.name !== 'SUPER_ADMIN' && user.id !== currentUserId && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => setConfirmConfig({ 
                              isOpen: true, 
                              title: "Supprimer ?", 
                              message: "Action irréversible.", 
                              type: 'danger', 
                              actionType: 'delete', 
                              data: user.id 
                            })} 
                            className="text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Supprimer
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
      </main>

      {/* MODAL CREATION / EDITION */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
              onClick={() => setIsModalOpen(false)} 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} 
              className="bg-white rounded-xl w-full max-w-md shadow-2xl relative flex flex-col max-h-[90vh]"
            >
              <div className="p-4 border-b flex justify-between items-center">
                <h2 className="font-bold">{editingUserId ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</h2>
                <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Nom complet</label>
                  <input 
                    type="text" value={form.name} 
                    onChange={e => setForm({...form, name: e.target.value})} 
                    className="w-full px-3 py-2 border rounded-md text-sm outline-none focus:border-primary" 
                    placeholder="Jean Dupont" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
                  <input 
                    type="email" value={form.email} 
                    onChange={e => setForm({...form, email: e.target.value})} 
                    className="w-full px-3 py-2 border rounded-md text-sm outline-none focus:border-primary" 
                    placeholder="jean@entreprise.com" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Rôle</label>
                  <select 
                    className="w-full px-3 py-2 border rounded-md text-sm bg-white outline-none focus:border-primary"
                    value={form.roleId}
                    onChange={(e) => setForm({...form, roleId: Number(e.target.value)})}
                  >
                    {roles.filter(r => r.name !== 'SUPER_ADMIN').map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Département</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <select 
                      className="w-full pl-9 pr-3 py-2 border rounded-md text-sm bg-white outline-none focus:border-primary"
                      value={form.departmentId}
                      onChange={(e) => setForm({...form, departmentId: e.target.value})}
                    >
                      <option value="">Aucun département</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div 
                  className="flex items-center justify-between p-3 border rounded-lg bg-slate-50 cursor-pointer" 
                  onClick={() => setForm({...form, hasPrivateSpaceAccess: !form.hasPrivateSpaceAccess})}
                >
                  <div className="flex gap-3 items-center">
                    <ShieldCheck className={`w-5 h-5 ${form.hasPrivateSpaceAccess ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span className="text-sm font-medium text-slate-700">Accès Espace Privé</span>
                  </div>
                  <div className={`w-10 h-5 rounded-full relative transition-colors ${form.hasPrivateSpaceAccess ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${form.hasPrivateSpaceAccess ? 'right-1' : 'left-1'}`} />
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t">
                  <label className="text-xs font-bold text-slate-500 uppercase">{editingUserId ? "Nouveau mot de passe" : "Mot de passe"}</label>
                  <div className="relative">
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={form.password} 
                      onChange={e => setForm({...form, password: e.target.value})} 
                      className="w-full px-3 py-2 border rounded-md text-sm outline-none focus:border-primary" 
                      placeholder="••••••••" 
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
                <Button variant="outline" onClick={() => setIsModalOpen(false)}>Annuler</Button>
                <Button onClick={handleSave} disabled={saving} className="bg-slate-900 text-white min-w-[120px]">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : (editingUserId ? "Enregistrer" : "Créer")}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRM DIALOG */}
      <AnimatePresence>
        {confirmConfig.isOpen && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
              onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))} 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} 
              className="bg-white rounded-xl w-full max-w-sm shadow-2xl relative p-6 text-center"
            >
              <div className={`w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center ${confirmConfig.type === 'danger' ? 'bg-rose-50 text-rose-500' : 'bg-orange-50 text-orange-500'}`}>
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">{confirmConfig.title}</h3>
              <p className="text-sm text-slate-500 mb-6">{confirmConfig.message}</p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={() => setConfirmConfig(p => ({...p, isOpen: false}))}>Annuler</Button>
                <Button 
                  className={confirmConfig.type === 'danger' ? 'bg-rose-500 text-white' : 'bg-slate-900 text-white'} 
                  onClick={() => executeAction(confirmConfig.actionType!, confirmConfig.data)}
                >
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
