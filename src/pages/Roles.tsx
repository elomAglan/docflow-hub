import { useState, useEffect } from 'react';
import { 
  Plus, Shield, Edit2, Trash2, Loader2, Lock, CheckCircle2, AlertTriangle, Fingerprint
} from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from '@/components/ui/dialog';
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
// 🔹 MODAL FORMULAIRE (ÉPURÉ)
// ==========================================
interface RoleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: Role | null;
  onSuccess: () => void;
}

function RoleFormModal({ open, onOpenChange, initialData, onSuccess }: RoleFormModalProps) {
  const [formData, setFormData] = useState({ name: '', description: '', permissions: [] as Permission[] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setFormData(initialData ? 
        { name: initialData.name, description: initialData.description || '', permissions: initialData.permissions || [] } : 
        { name: '', description: '', permissions: [] }
      );
    }
  }, [open, initialData]);

  const togglePermission = (perm: Permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(perm) ? prev.permissions.filter(p => p !== perm) : [...prev.permissions, perm]
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name) return toast.error("Nom obligatoire");
    setLoading(true);
    try {
      const payload = { ...formData, name: formData.name.toUpperCase() };
      if (initialData) await rolesService.updateRole(initialData.id, payload);
      else await rolesService.createRole(payload);
      toast.success(initialData ? "Mis à jour" : "Créé");
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      toast.error("Erreur de sauvegarde");
    } finally {
      setLoading(false);
    }
  };

  const isSystem = initialData && SYSTEM_ROLES.includes(initialData.name);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-0 overflow-hidden border-none rounded-3xl shadow-2xl">
        <div className="flex flex-col md:flex-row min-h-[400px]">
          {/* Sidebar Info */}
          <div className="md:w-1/3 bg-slate-900 p-8 text-white flex flex-col justify-between">
            <div>
              <Fingerprint className="w-10 h-10 mb-4 opacity-50" />
              <h2 className="text-xl font-bold uppercase tracking-tight">{initialData ? 'Modifier' : 'Nouveau'} Rôle</h2>
              <p className="text-slate-400 text-[11px] uppercase mt-2 tracking-widest leading-relaxed">Définissez les limites d'accès pour ce groupe d'utilisateurs.</p>
            </div>
            {isSystem && <Badge className="bg-amber-500/20 text-amber-500 border-none py-1 justify-center gap-2"><Lock className="w-3 h-3"/> SYSTÈME</Badge>}
          </div>

          {/* Form Content */}
          <div className="md:w-2/3 p-8 bg-white">
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Code Rôle</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} disabled={isSystem} className="h-10 rounded-xl bg-slate-50 border-none font-bold text-xs" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Description</label>
                  <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} disabled={isSystem} className="h-10 rounded-xl bg-slate-50 border-none text-xs" />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Permissions actives</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_PERMISSIONS.map(p => (
                    <button
                      key={p}
                      type="button"
                      disabled={isSystem || loading}
                      onClick={() => togglePermission(p)}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border transition-all text-left",
                        formData.permissions.includes(p) ? "bg-slate-900 border-slate-900 text-white shadow-md" : "bg-slate-50 border-transparent text-slate-400"
                      )}
                    >
                      <CheckCircle2 className={cn("w-4 h-4", formData.permissions.includes(p) ? "text-white" : "text-slate-200")} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">{p}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-xs font-bold uppercase">Annuler</Button>
                {!isSystem && (
                  <Button onClick={handleSubmit} disabled={loading} className="bg-slate-900 rounded-xl px-6 text-xs font-bold uppercase">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================
// 🔹 PAGE PRINCIPALE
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
    } catch { toast.error("Erreur réseau"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRoles(); }, []);

  const user = authService.getUser();
  const canModify = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role?.name || '');

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Permissions</h1>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Gestion des accès de sécurité</p>
        </div>
        <Button onClick={() => { setEditingRole(null); setIsFormOpen(true); }} className="bg-slate-900 rounded-2xl h-11 px-6 text-xs font-bold uppercase tracking-widest shadow-lg">
          <Plus className="w-4 h-4 mr-2" /> Nouveau Rôle
        </Button>
      </div>

      <Card className="border-slate-100 shadow-sm rounded-3xl overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow className="border-slate-100">
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5 px-8">Rôle</TableHead>
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5">Permissions</TableHead>
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5 text-center">Membres</TableHead>
              <TableHead className="py-5 px-8 text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} className="py-20 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-300"/></TableCell></TableRow>
            ) : roles.map(role => {
              const isSystem = SYSTEM_ROLES.includes(role.name);
              return (
                <TableRow key={role.id} className="hover:bg-slate-50/50 border-slate-50 transition-colors">
                  <TableCell className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", isSystem ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>
                        <Shield className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-black text-slate-900 text-sm uppercase flex items-center gap-2">
                          {role.name} {isSystem && <Lock className="w-3 h-3 text-slate-300" />}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase tracking-tight">{role.description}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {role.permissions?.map(perm => (
                        <Badge key={perm} className="bg-white border-slate-100 text-slate-500 text-[8px] font-bold uppercase px-2 shadow-none">
                          {perm}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-bold text-xs text-slate-600">
                    {role.userCount}
                  </TableCell>
                  <TableCell className="px-8 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingRole(role); setIsFormOpen(true); }} className="h-8 w-8 rounded-lg hover:bg-white hover:shadow-sm">
                        <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                      </Button>
                      {!isSystem && canModify && (
                        <Button variant="ghost" size="icon" onClick={() => setDeletingRole(role)} className="h-8 w-8 rounded-lg hover:bg-red-50 text-red-400">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <RoleFormModal open={isFormOpen} onOpenChange={setIsFormOpen} initialData={editingRole} onSuccess={fetchRoles} />

      <AlertDialog open={!!deletingRole} onOpenChange={() => setDeletingRole(null)}>
        <AlertDialogContent className="rounded-3xl border-none p-8 max-w-sm">
          <AlertDialogHeader>
            <AlertTriangle className="w-10 h-10 text-red-600 mb-2" />
            <AlertDialogTitle className="text-xl font-bold uppercase">Supprimer ce rôle ?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Les utilisateurs rattachés à <span className="font-bold text-slate-900">{deletingRole?.name}</span> perdront leurs accès.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="rounded-xl text-xs font-bold uppercase border-none bg-slate-100">Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (deletingRole) await rolesService.deleteRole(deletingRole.id);
              toast.success("Révoqué");
              fetchRoles();
              setDeletingRole(null);
            }} className="bg-red-600 rounded-xl text-xs font-bold uppercase">Confirmer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}