import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, CardContent, CardHeader, CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, Shield, Edit2, Trash2, Loader2, Lock, Key, CheckCircle2, AlertTriangle, Fingerprint
} from 'lucide-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Input } from '@/components/ui/input';
import { toast } from "sonner";
import { authService } from "@/services/authService";
import { rolesService, Role, Permission } from "@/services/roles.service";
import { cn } from "@/lib/utils";

const ALL_PERMISSIONS: Permission[] = ['view', 'upload', 'download', 'update', 'delete', 'archive'];
const SYSTEM_ROLES = ['SUPER_ADMIN', 'ADMIN'];

// ==========================================
// 🔹 COMPOSANT: Formulaire Création / Edition (Version Large)
// ==========================================
interface RoleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Role | null;
  onSuccess: () => void;
}

function RoleFormModal({ open, onOpenChange, initialData, onSuccess }: RoleFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setDescription(initialData.description || '');
        setPermissions(initialData.permissions || []);
      } else {
        setName('');
        setDescription('');
        setPermissions([]);
      }
    }
  }, [open, initialData]);

  const togglePermission = (perm: Permission) => {
    setPermissions(prev =>
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = async () => {
    if (!name) {
      toast.error("Le nom du rôle est obligatoire");
      return;
    }
    setLoading(true);
    try {
      const payload = { name: name.toUpperCase(), description, permissions };
      if (initialData) {
        await rolesService.updateRole(initialData.id, payload);
        toast.success("Rôle mis à jour");
      } else {
        await rolesService.createRole(payload);
        toast.success("Rôle créé avec succès");
      }
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  const isSystemRole = initialData && SYSTEM_ROLES.includes(initialData.name);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden bg-white">
        <div className="flex flex-col md:flex-row h-full">
          {/* Sidebar decorative du modal */}
          <div className="md:w-1/3 bg-slate-900 p-8 text-white flex flex-col justify-between">
            <div>
              <div className="p-3 bg-white/10 w-fit rounded-2xl mb-6">
                <Fingerprint className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-tighter mb-2 leading-tight">
                {initialData ? 'Édition' : 'Nouveau'} <br/> Privilège
              </h2>
              <p className="text-slate-400 text-xs font-medium uppercase tracking-widest leading-relaxed">
                Configurez les accès granulaires pour votre organisation.
              </p>
            </div>
            {isSystemRole && (
              <div className="flex items-center gap-2 text-[10px] font-bold text-amber-400 uppercase tracking-widest bg-amber-400/10 p-3 rounded-xl">
                <Lock className="w-3 h-3" /> Rôle Système Protégé
              </div>
            )}
          </div>

          {/* Formulaire principal */}
          <div className="md:w-2/3 p-8">
            <div className="grid gap-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Identifiant Unique</label>
                  <Input 
                    placeholder="EX: RH_MANAGER" 
                    className="bg-slate-50 border-none h-11 rounded-xl font-bold uppercase text-xs focus-visible:ring-slate-900"
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading || isSystemRole} 
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Description</label>
                  <Input 
                    placeholder="Brève description..." 
                    className="bg-slate-50 border-none h-11 rounded-xl font-medium text-xs focus-visible:ring-slate-900"
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={loading || isSystemRole} 
                  />
                </div>
              </div>

              <div className="grid gap-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Matrice de droits (Select multiple)</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 bg-slate-50 p-4 rounded-[1.5rem]">
                  {ALL_PERMISSIONS.map(p => (
                    <button 
                      key={p} 
                      type="button"
                      disabled={isSystemRole || loading}
                      onClick={() => togglePermission(p)}
                      className={cn(
                        "flex items-center gap-2 p-2.5 rounded-xl border transition-all text-left",
                        permissions.includes(p) 
                          ? "bg-white border-slate-900 shadow-sm" 
                          : "bg-transparent border-transparent opacity-40 grayscale hover:opacity-100 hover:grayscale-0"
                      )}
                    >
                      <CheckCircle2 className={cn("w-3.5 h-3.5", permissions.includes(p) ? "text-slate-900" : "text-slate-300")} />
                      <span className="text-[10px] font-black uppercase tracking-tight">{p}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl font-bold uppercase text-[10px]">
                Annuler
              </Button>
              {!isSystemRole && (
                <Button onClick={handleSubmit} disabled={loading} className="bg-slate-900 hover:bg-black rounded-xl px-8 font-bold uppercase text-[10px] h-11 transition-all">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Appliquer les droits"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================
// 🔹 COMPOSANT PRINCIPAL: Page Rôles
// ==========================================
export default function Roles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);

  const fetchRoles = async () => {
    try {
      const data = await rolesService.getRoles();
      setRoles(data);
    } catch (err: any) {
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRoles(); }, []);

  const confirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await rolesService.deleteRole(deletingRole.id);
      toast.success("Rôle révoqué avec succès");
      setDeletingRole(null);
      await fetchRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Échec");
    }
  };

  const user = authService.getUser();
  const userRoleName = user?.role?.name || '';
  const userPermissions = (user?.role?.permissions as unknown as string[]) || [];
  const canModify = ['SUPER_ADMIN', 'ADMIN'].includes(userRoleName) || userPermissions.includes('update');

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-2 h-16 rounded-full bg-slate-900" />
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase leading-none">
              Rôles & Accès
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-2 italic">Gérer la hiérarchie des permissions organisationnelles</p>
          </div>
        </div>
        <Button 
          className="bg-slate-900 hover:bg-black text-white rounded-2xl h-12 px-6 font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-slate-200"
          onClick={() => { setEditingRole(null); setIsFormOpen(true); }}
        >
          <Plus className="w-4 h-4 mr-2" /> Créer un privilège
        </Button>
      </div>

      <Card className="border-slate-100 shadow-2xl shadow-slate-200/40 rounded-[2.5rem] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="border-slate-100 hover:bg-transparent">
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] py-6 px-8 tracking-widest">Entité</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest">Droits d'accès</TableHead>
                <TableHead className="text-center font-bold text-slate-400 uppercase text-[10px] tracking-widest">Membres</TableHead>
                <TableHead className="text-right font-bold text-slate-400 uppercase text-[10px] tracking-widest px-8">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-slate-200"/></TableCell></TableRow>
              ) : roles.map(role => {
                const isSystem = SYSTEM_ROLES.includes(role.name);
                return (
                  <TableRow key={role.id} className="group border-slate-50 hover:bg-slate-50/50 transition-all">
                    <TableCell className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center shadow-inner",
                          isSystem ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400 group-hover:bg-slate-200 group-hover:text-slate-900"
                        )}>
                           <Shield className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-black text-slate-900 uppercase tracking-tighter flex items-center gap-2 leading-none">
                            {role.name}
                            {isSystem && <Lock className="w-3 h-3 text-slate-400" />}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tight">{role.description}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {role.permissions?.map(perm => (
                          <Badge 
                            key={perm} 
                            className="bg-white border border-slate-100 text-slate-500 text-[9px] font-black uppercase px-2 py-0.5 rounded-lg shadow-sm"
                          >
                            {perm}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-xs font-black bg-slate-100 px-3 py-1 rounded-full text-slate-600">{role.userCount}</span>
                    </TableCell>
                    <TableCell className="text-right px-8">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {canModify && (
                          <Button variant="ghost" size="icon" className="rounded-xl hover:bg-white hover:shadow-md" onClick={() => { setEditingRole(role); setIsFormOpen(true); }}>
                            <Edit2 className="w-4 h-4 text-slate-400" />
                          </Button>
                        )}
                        {canModify && !isSystem && (
                          <Button variant="ghost" size="icon" className="rounded-xl hover:bg-red-50 text-red-400" onClick={() => setDeletingRole(role)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <RoleFormModal open={isFormOpen} onOpenChange={setIsFormOpen} initialData={editingRole} onSuccess={fetchRoles} />

      <AlertDialog open={!!deletingRole} onOpenChange={() => setDeletingRole(null)}>
        <AlertDialogContent className="rounded-[2.5rem] p-8 border-none shadow-2xl">
          <AlertDialogHeader>
            <div className="p-4 bg-red-50 w-fit rounded-2xl mb-4">
               <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <AlertDialogTitle className="text-2xl font-black uppercase tracking-tighter">Révoquer le privilège ?</AlertDialogTitle>
            <AlertDialogDescription className="font-medium text-slate-500">
              Le rôle <b className="text-slate-900">{deletingRole?.name}</b> sera supprimé. Les utilisateurs liés perdront leurs droits immédiatement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-8">
            <AlertDialogCancel className="rounded-xl font-bold uppercase text-xs border-slate-100">Retour</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 rounded-xl px-8 font-bold uppercase text-xs h-11">
              Confirmer la suppression
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}