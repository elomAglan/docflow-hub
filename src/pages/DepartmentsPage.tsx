import React, { useEffect, useState } from 'react';
import { DepartmentService, Department } from '@/services/department.service';
import { usersService, User } from '@/services/users.service';
import { Plus, Users, UserPlus, Trash2, Edit2, ShieldCheck, MoreVertical, X } from 'lucide-react';

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export const DepartmentsPage: React.FC = () => {
  const { toast } = useToast();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // --- Auth & Roles ---
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const userRole = (user?.role?.name || user?.role || "").toUpperCase();
  const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

  // --- Form State ---
  const [editId, setEditId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', managerId: '' });
  const [submitting, setSubmitting] = useState(false);

  // --- Members Sidebar State ---
  const [selectedDeptMembers, setSelectedDeptMembers] = useState<Department | null>(null);
  const [deptUsers, setDeptUsers] = useState<User[]>([]);
  const [userToAddId, setUserToAddId] = useState<string>('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptsData, usersData] = await Promise.all([
        DepartmentService.getAll(),
        usersService.getUsersByCompany(),
      ]);
      setDepartments(deptsData);
      setAllUsers(usersData);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleOpenCreate = () => {
    setEditId(null);
    setFormData({ name: '', description: '', managerId: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (d: Department) => {
    setEditId(d.id);
    setFormData({ name: d.name, description: d.description || '', managerId: d.manager?.id || '' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editId) {
        await DepartmentService.update(editId, { name: formData.name, description: formData.description });
        await DepartmentService.assignManager(editId, formData.managerId || null);
        toast({ title: "Succès", description: "Département mis à jour." });
      } else {
        const companyId = user?.companyId || user?.company?.id || '';
        const newDept = await DepartmentService.create({ ...formData, companyId });
        if (formData.managerId) await DepartmentService.assignManager(newDept.id, formData.managerId);
        toast({ title: "Succès", description: "Département créé avec succès." });
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await DepartmentService.remove(id);
      setDepartments(prev => prev.filter(d => d.id !== id));
      toast({ title: "Supprimé", description: "Le département a été retiré." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Action impossible", description: err.message });
    }
  };

  const loadMembers = async (dept: Department) => {
    setSelectedDeptMembers(dept);
    try {
      const members = await DepartmentService.getDepartmentUsers(dept.id);
      setDeptUsers(members);
    } catch (err) {
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de charger les membres." });
    }
  };

  return (
    <div className="p-8 bg-slate-50/50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Départements</h1>
          <p className="text-slate-500">Gérez les structures de votre organisation et leurs membres.</p>
        </div>
        {isAdmin && (
          <Button onClick={handleOpenCreate} className="gap-2 shadow-lg">
            <Plus className="w-4 h-4" /> Nouveau département
          </Button>
        )}
      </div>

      {/* Grid of Departments */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-[200px] w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((d) => (
            <Card key={d.id} className="group hover:shadow-md transition-all border-slate-200 overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="p-2 bg-blue-50 rounded-lg group-hover:bg-blue-600 transition-colors">
                    <ShieldCheck className="w-5 h-5 text-blue-600 group-hover:text-white" />
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(d)} className="h-8 w-8">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(d.id)} className="h-8 w-8 text-red-500 hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
                <CardTitle className="mt-4 text-xl">{d.name}</CardTitle>
                <CardDescription className="line-clamp-2 min-h-[40px]">
                  {d.description || "Aucune description fournie pour ce département."}
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Manager</span>
                  {d.manager ? (
                    <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-none uppercase text-[10px]">
                      {d.manager.name}
                    </Badge>
                  ) : (
                    <span className="italic text-slate-400">Non assigné</span>
                  )}
                </div>
              </CardContent>
              <CardFooter className="bg-slate-50/50 border-t p-3">
                <Button variant="ghost" className="w-full gap-2 text-slate-600" onClick={() => loadMembers(d)}>
                  <Users className="w-4 h-4" /> Voir les membres
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Creation/Edition Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editId ? 'Modifier le département' : 'Créer un département'}</DialogTitle>
              <DialogDescription>Remplissez les informations ci-dessous pour structurer votre équipe.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nom du département *</Label>
                <Input id="name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ex: Ressources Humaines" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="desc">Description</Label>
                <Input id="desc" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Courte description..." />
              </div>
              <div className="grid gap-2">
                <Label>Manager Responsable *</Label>
                <Select value={formData.managerId} onValueChange={val => setFormData({...formData, managerId: val})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un utilisateur" />
                  </SelectTrigger>
                  <SelectContent>
                    {allUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Opération en cours..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Members Drawer/Overlay */}
      {selectedDeptMembers && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setSelectedDeptMembers(null)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b flex justify-between items-center bg-white">
              <div>
                <h2 className="font-bold text-xl text-slate-900">Membres</h2>
                <p className="text-sm text-slate-500">{selectedDeptMembers.name}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDeptMembers(null)}><X className="w-5 h-5" /></Button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-slate-400">Ajouter un collaborateur</Label>
                <div className="flex gap-2">
                  <Select value={userToAddId} onValueChange={setUserToAddId}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Choisir..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allUsers.filter(u => !deptUsers.some(du => du.id === u.id)).map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="icon" onClick={async () => {
                    try {
                      const u = await DepartmentService.addUserToDepartment(selectedDeptMembers.id, userToAddId);
                      setDeptUsers([...deptUsers, u]);
                      setUserToAddId('');
                      toast({ title: "Ajouté", description: "Membre ajouté au département." });
                    } catch (err: any) { toast({ variant: "destructive", title: "Erreur", description: err.message }); }
                  }} disabled={!userToAddId}><UserPlus className="w-4 h-4" /></Button>
                </div>
              </div>

              <div className="space-y-3 mt-6">
                <Label className="text-xs uppercase font-bold text-slate-400">Liste des membres ({deptUsers.length})</Label>
                <div className="space-y-2">
                  {deptUsers.map(u => (
                    <div key={u.id} className="flex justify-between items-center p-3 rounded-xl border border-slate-100 bg-slate-50/50 group">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                          {u.name.charAt(0)}
                        </div>
                        <span className="text-sm font-medium text-slate-700">{u.name}</span>
                      </div>
                      <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 hover:bg-red-50 transition-all" 
                        onClick={async () => {
                          if(!confirm("Retirer ce membre ?")) return;
                          await DepartmentService.removeUserFromDepartment(u.id);
                          setDeptUsers(prev => prev.filter(item => item.id !== u.id));
                        }}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};