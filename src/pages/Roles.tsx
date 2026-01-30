import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, CardContent, CardHeader, CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, Shield, Edit2, Trash2, Loader2, Lock 
} from 'lucide-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';

// ✅ CORRECTION 1 : Import correct pour Shadcn UI
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Input } from '@/components/ui/input';
import toast, { Toaster } from 'react-hot-toast';
import { authService } from "@/services/authService";
import { rolesService, Role, Permission } from "@/services/roles.service";

// 🔹 Liste des permissions disponibles
const ALL_PERMISSIONS: Permission[] = ['view', 'upload', 'download', 'update', 'delete', 'archive'];
const SYSTEM_ROLES = ['SUPER_ADMIN', 'ADMIN'];

// ==========================================
// 🔹 COMPOSANT: Formulaire Création / Edition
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
      const payload = { 
        name: name.toUpperCase(), 
        description, 
        permissions 
      };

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
      toast.error(err.response?.data?.message || err.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  const isEditMode = !!initialData;
  const isSystemRole = initialData && SYSTEM_ROLES.includes(initialData.name);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Modifier le rôle' : 'Créer un nouveau rôle'}</DialogTitle>
          <DialogDescription>
            {isSystemRole ? "Ce rôle système ne peut pas être modifié." : "Définissez le nom et les permissions."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Nom du rôle</label>
            <Input 
              placeholder="Ex: MANAGER" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              disabled={loading || isSystemRole} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Description</label>
            <Input 
              placeholder="Description des responsabilités" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading || isSystemRole} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Permissions</label>
            <div className="flex flex-wrap gap-4 border p-4 rounded-md bg-slate-50/50">
              {ALL_PERMISSIONS.map(p => (
                <label key={p} className={`flex items-center gap-2 ${isSystemRole ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 h-4 w-4"
                    checked={permissions.includes(p)}
                    onChange={() => togglePermission(p)}
                    disabled={loading || isSystemRole}
                  />
                  <span className="text-sm capitalize">{p}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Annuler
          </Button>
          {!isSystemRole && (
            <Button onClick={handleSubmit} disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEditMode ? 'Mettre à jour' : 'Créer'}
            </Button>
          )}
        </DialogFooter>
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
      toast.error("Erreur de chargement des rôles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const confirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await rolesService.deleteRole(deletingRole.id);
      toast.success("Rôle supprimé");
      setDeletingRole(null);
      await fetchRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erreur de suppression");
    }
  };

  const user = authService.getUser();
  
  // ✅ CORRECTION 2 : Les permissions sont dans user.role.permissions
  const userRoleName = user?.role?.name || '';
  const userPermissions = (user?.role?.permissions as unknown as string[]) || [];
  
  const canModify = ['SUPER_ADMIN', 'ADMIN'].includes(userRoleName) || userPermissions.includes('update');

  return (
    <div className="p-6 space-y-6">
      <Toaster position="top-right" />
      
      <PageHeader
        title="Gestion des Rôles"
        description="Gérez les permissions et les accès de l'organisation."
        actions={
          <Button className="gap-2" onClick={() => { setEditingRole(null); setIsFormOpen(true); }}>
            <Plus className="w-4 h-4" /> Nouveau rôle
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" /> Liste des Rôles
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rôle</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead className="text-center">Membres</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-10"><Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground"/></TableCell></TableRow>
              ) : roles.map(role => {
                const isSystem = SYSTEM_ROLES.includes(role.name);
                return (
                  <TableRow key={role.id} className="group">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold flex items-center gap-2">
                          {role.name}
                          {/* ✅ CORRECTION 3 : Suppression de 'title' sur l'icône Lucide */}
                          {isSystem && <span title="Rôle système verrouillé"><Lock className="w-3 h-3 text-muted-foreground" /></span>}
                        </span>
                        <span className="text-xs text-muted-foreground">{role.description}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions?.map(perm => (
                          <Badge 
                            key={perm} 
                            // ✅ Cast explicite pour éviter l'erreur de comparaison TypeScript
                            variant={(perm as string) === 'update' ? "default" : "secondary"} 
                            className="text-[10px] uppercase"
                          >
                            {perm}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{role.userCount}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {canModify && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => { setEditingRole(role); setIsFormOpen(true); }}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        )}
                        {canModify && !isSystem && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-destructive hover:bg-destructive/10" 
                            onClick={() => setDeletingRole(role)}
                          >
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

      <RoleFormModal 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen}
        initialData={editingRole}
        onSuccess={fetchRoles}
      />

      <AlertDialog open={!!deletingRole} onOpenChange={() => setDeletingRole(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le rôle {deletingRole?.name} ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Vous ne pourrez pas supprimer ce rôle s'il est encore attribué à des utilisateurs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              Confirmer la suppression
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}