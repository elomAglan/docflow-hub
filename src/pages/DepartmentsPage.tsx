import React, { useEffect, useState } from 'react';
import { DepartmentService, Department } from '@/services/department.service';
import { usersService, User } from '@/services/users.service';
import { Plus, Users, UserPlus, Trash2, Edit2, ShieldCheck, X } from 'lucide-react';
import { toast } from "sonner"; // 🔹 On utilise Sonner ici

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { authService } from "@/services/authService";

export const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // --- Auth ---
  const roleName = authService.getRoleName()?.toUpperCase() || "";
  const isAdmin = roleName === "ADMIN" || roleName === "SUPER_ADMIN";

  // --- Form State ---
  const [editId, setEditId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', managerId: '' });
  const [submitting, setSubmitting] = useState(false);

  // --- Members Sidebar ---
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
      toast.error(err.message || "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editId) {
        await DepartmentService.update(editId, { name: formData.name, description: formData.description });
        await DepartmentService.assignManager(editId, formData.managerId || null);
        toast.success("Département mis à jour");
      } else {
        const user = JSON.parse(localStorage.getItem("user") || "{}");
        const companyId = user?.companyId || "";
        const newDept = await DepartmentService.create({ ...formData, companyId });
        if (formData.managerId) await DepartmentService.assignManager(newDept.id, formData.managerId);
        toast.success("Département créé");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      // ✅ Affiche le message précis du backend (ex: quota atteint)
      toast.error(err.response?.data?.message || err.message || "Une erreur est survenue");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if(!confirm("Supprimer ce département ?")) return;
    try {
      await DepartmentService.remove(id);
      setDepartments(prev => prev.filter(d => d.id !== id));
      toast.success("Département supprimé");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Action impossible");
    }
  };

  const loadMembers = async (dept: Department) => {
    setSelectedDeptMembers(dept);
    try {
      const members = await DepartmentService.getDepartmentUsers(dept.id);
      setDeptUsers(members);
    } catch (err) {
      toast.error("Erreur de chargement des membres");
    }
  };

  return (
    <div className="p-8 bg-slate-50/50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Départements</h1>
          <p className="text-slate-500">Gérez les structures de votre organisation.</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { setEditId(null); setFormData({name:'', description:'', managerId:''}); setIsModalOpen(true); }} className="gap-2 bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Nouveau département
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-[200px] w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((d) => (
            <Card key={d.id} className="group hover:shadow-md transition-all border-slate-200">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="p-2 bg-blue-50 rounded-lg group-hover:bg-blue-600 transition-colors">
                    <ShieldCheck className="w-5 h-5 text-blue-600 group-hover:text-white" />
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                        setEditId(d.id);
                        setFormData({ name: d.name, description: d.description || '', managerId: d.manager?.id || '' });
                        setIsModalOpen(true);
                      }}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => handleDelete(d.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
                <CardTitle className="mt-4 text-xl">{d.name}</CardTitle>
                <CardDescription className="line-clamp-2">{d.description || "Aucune description."}</CardDescription>
              </CardHeader>
              <CardContent>
                 <div className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Manager</span>
                  {d.manager ? <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-none">{d.manager.name}</Badge> : <span className="italic text-slate-400">Non assigné</span>}
                </div>
              </CardContent>
              <CardFooter className="bg-slate-50/50 border-t p-3">
                <Button variant="ghost" className="w-full gap-2" onClick={() => loadMembers(d)}>
                  <Users className="w-4 h-4" /> Membres
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Création/Edition */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editId ? 'Modifier' : 'Nouveau département'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Nom *</Label>
                <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
              </div>
              <div className="grid gap-2">
                <Label>Manager *</Label>
                <Select value={formData.managerId} onValueChange={val => setFormData({...formData, managerId: val})}>
                  <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                  <SelectContent>
                    {allUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-700">
                {submitting ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sidebar Membres */}
      {selectedDeptMembers && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedDeptMembers(null)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b flex justify-between items-center">
              <div>
                <h2 className="font-bold text-xl">{selectedDeptMembers.name}</h2>
                <p className="text-sm text-slate-500">Gestion des membres</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDeptMembers(null)}><X className="w-5 h-5" /></Button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-slate-400">Ajouter un membre</Label>
                <div className="flex gap-2">
                  <Select value={userToAddId} onValueChange={setUserToAddId}>
                    <SelectTrigger className="flex-1"><SelectValue placeholder="Choisir..." /></SelectTrigger>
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
                      toast.success("Membre ajouté");
                    } catch (err: any) { toast.error(err.message); }
                  }} disabled={!userToAddId}><UserPlus className="w-4 h-4" /></Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-slate-400">Membres actuels ({deptUsers.length})</Label>
                <div className="space-y-2">
                  {deptUsers.map(u => (
                    <div key={u.id} className="flex justify-between items-center p-3 rounded-lg border bg-slate-50/50">
                      <span className="text-sm font-medium">{u.name}</span>
                      <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-600" onClick={async () => {
                        await DepartmentService.removeUserFromDepartment(u.id);
                        setDeptUsers(prev => prev.filter(item => item.id !== u.id));
                        toast.success("Membre retiré");
                      }}><Trash2 className="w-4 h-4" /></Button>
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