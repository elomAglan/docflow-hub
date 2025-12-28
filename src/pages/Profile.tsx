import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input'; // Ajouté pour la cohérence UI
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Edit, User, Mail, Calendar, Briefcase, CreditCard, X, Lock, AlertTriangle } from 'lucide-react';
import { profileService, UserProfile, OrganizationProfile } from '@/services/profile.service';
import { authService } from '@/services/authService';
import { motion, AnimatePresence } from 'framer-motion';

type AlertType = "success" | "error" | "warning";
interface Alert {
  id: number;
  type: AlertType;
  message: string;
}

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Alertes ---
  const [alerts, setAlerts] = useState<Alert[]>([]);

  // --- Modals ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);

  // --- Formulaires ---
  const [editName, setEditName] = useState('');
  const [editCompanyName, setEditCompanyName] = useState('');
  const [passwords, setPasswords] = useState({ current: '', new: '' });
  const [saving, setSaving] = useState(false);

  const addAlert = (type: AlertType, message: string) => {
    const id = Date.now();
    setAlerts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => removeAlert(id), 5000);
  };

  const removeAlert = (id: number) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  };

  const getAlertStyle = (type: AlertType) => {
    switch (type) {
      case "success": return "bg-emerald-50 border-emerald-200 text-emerald-800";
      case "error": return "bg-rose-50 border-rose-200 text-rose-800";
      case "warning": return "bg-amber-50 border-amber-200 text-amber-800";
      default: return "";
    }
  };

  useEffect(() => {
    if (!authService.isLoggedIn()) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const res = await profileService.getProfile();
        setUser(res.user);
        setOrganization(res.organization);
      } catch (error: any) {
        addAlert("error", error.message || "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [navigate]);

  // 🔹 Calcul du rôle (en tenant compte de l'objet Role)
  const roleName = user?.role?.name || 'USER';
  const isAdmin = roleName === 'ADMIN' || roleName === 'SUPER_ADMIN';

  const handleSaveProfile = async () => {
    if (!isAdmin) return;

    if (!editName.trim() || !editCompanyName.trim()) {
      addAlert("warning", "Le nom et l'entreprise sont requis");
      return;
    }
    try {
      setSaving(true);
      const updatedUser = await profileService.updateProfile({ name: editName });
      const updatedOrg = await profileService.updateOrganization({ name: editCompanyName });
      
      setUser(updatedUser);
      setOrganization(updatedOrg);
      
      addAlert("success", "Profil mis à jour !");
      setIsModalOpen(false);
    } catch (error: any) {
      addAlert("error", error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwords.current || !passwords.new) {
      addAlert("warning", "Veuillez remplir les deux champs");
      return;
    }
    try {
      setSaving(true);
      // Correction de l'appel : passage de deux arguments
      await profileService.changePassword(passwords.current, passwords.new);
      addAlert("success", "Mot de passe modifié avec succès");
      setIsPassModalOpen(false);
      setPasswords({ current: '', new: '' });
    } catch (error: any) {
      addAlert("error", error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="p-10 flex justify-center items-center h-full text-muted-foreground animate-pulse">
      Chargement du profil...
    </div>
  );
  
  if (!user) return <p className="p-6 text-destructive text-center">Impossible de récupérer les données.</p>;

  const formatDate = (iso: string | undefined) => (iso ? new Date(iso).toLocaleDateString('fr-FR') : '-');

  return (
    <div className="p-6 space-y-6">
      {/* Alertes Animées */}
      <div className="fixed top-4 right-4 z-[100] space-y-3 w-full max-w-sm">
        <AnimatePresence>
          {alerts.map((alert) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`flex items-center justify-between p-4 rounded-xl border shadow-lg ${getAlertStyle(alert.type)}`}
            >
              <p className="text-sm font-medium">{alert.message}</p>
              <button onClick={() => removeAlert(alert.id)} className="ml-4 opacity-50 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <PageHeader
        title="Mon profil"
        description="Consultez vos informations personnelles et gérez votre sécurité"
        actions={
          isAdmin && (
            <Button variant="outline" className="gap-2" onClick={() => {
              setEditName(user.name);
              setEditCompanyName(organization?.name || '');
              setIsModalOpen(true);
            }}>
              <Edit className="w-4 h-4" /> Modifier les infos
            </Button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profil & Organisation */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm border-muted">
            <CardContent className="p-6 flex flex-col lg:flex-row gap-6 items-center">
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary border border-primary/20">
                {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 space-y-2 text-center lg:text-left">
                <h2 className="text-2xl font-bold text-slate-800">{user.name}</h2>
                <div className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[10px] font-black uppercase text-slate-600 border border-slate-200">
                  {roleName}
                </div>
                <div className="flex flex-col sm:flex-row sm:gap-6 mt-4 items-center lg:items-start text-muted-foreground">
                  <div className="flex items-center gap-2 text-sm"><Mail className="w-4 h-4" />{user.email}</div>
                  <div className="flex items-center gap-2 text-sm"><Calendar className="w-4 h-4" />Inscrit le {formatDate(user.createdAt)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {organization ? (
            <Card className="shadow-sm border-muted">
              <CardHeader><CardTitle className="text-lg">Organisation rattachée</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 text-sm">
                  <Briefcase className="w-4 h-4 text-primary" />
                  <span className="font-medium">{organization.name}</span>
                </div>
                
                {isAdmin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t">
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <CreditCard className="w-4 h-4" />
                      <span>Plan : <span className="font-bold text-slate-700 capitalize">{organization.plan}</span></span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <User className="w-4 h-4" />
                      <span>Utilisateurs : {organization.usersCount}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground sm:col-span-2">
                      <Calendar className="w-4 h-4" />
                      <span>Abonnement : du {formatDate(organization.subscriptionStart)} au {formatDate(organization.subscriptionEnd)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="p-6 border border-dashed rounded-lg text-center text-muted-foreground text-sm">
              Aucune organisation associée.
            </div>
          )}
        </div>

        {/* Actions Rapides */}
        <div className="space-y-6">
          <Card className="shadow-sm border-muted">
            <CardHeader><CardTitle className="text-lg">Sécurité</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start gap-2 h-11" onClick={() => setIsPassModalOpen(true)}>
                <Lock className="w-4 h-4" /> Changer le mot de passe
              </Button>
              {isAdmin && roleName !== 'SUPER_ADMIN' && (
                <div className="pt-4 mt-4 border-t">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold mb-2">Zone de danger</p>
                  <Button variant="ghost" className="w-full justify-start gap-2 h-11 text-destructive hover:bg-destructive/10" onClick={() => addAlert("warning", "Veuillez contacter le Super Admin")}>
                    <AlertTriangle className="w-4 h-4" /> Supprimer mon compte
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex justify-center pt-10">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-muted-foreground">Retour en arrière</Button>
      </div>

      {/* MODAL MODIFIER PROFIL */}
      {isModalOpen && isAdmin && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[150]" onClick={() => setIsModalOpen(false)}>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-5" 
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold">Mettre à jour les infos</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400">Votre Nom</label>
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400">Nom de l'entreprise</label>
                <Input value={editCompanyName} onChange={(e) => setEditCompanyName(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="ghost" onClick={() => setIsModalOpen(false)} disabled={saving}>Annuler</Button>
              <Button onClick={handleSaveProfile} disabled={saving} className="px-6">
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* MODAL CHANGER PASSWORD */}
      {isPassModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[150]" onClick={() => setIsPassModalOpen(false)}>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-5" 
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold flex items-center gap-2"><Lock className="w-5 h-5" /> Sécurité</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400">Mot de passe actuel</label>
                <Input 
                  type="password" 
                  value={passwords.current} 
                  onChange={(e) => setPasswords({...passwords, current: e.target.value})} 
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400">Nouveau mot de passe</label>
                <Input 
                  type="password" 
                  value={passwords.new} 
                  onChange={(e) => setPasswords({...passwords, new: e.target.value})} 
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="ghost" onClick={() => setIsPassModalOpen(false)} disabled={saving}>Annuler</Button>
              <Button onClick={handleChangePassword} disabled={saving} className="px-6">
                {saving ? 'Mise à jour...' : 'Confirmer'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}