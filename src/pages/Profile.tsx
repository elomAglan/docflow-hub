// src/pages/Profile.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Edit, User, Mail, Calendar, Briefcase, CreditCard, X, Lock } from 'lucide-react';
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
        if (error.message.includes("Token")) navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [navigate]);

  const handleSaveProfile = async () => {
    // Sécurité logicielle supplémentaire
    if (user?.role === 'user') return;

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
      await profileService.changePassword({ 
        currentPassword: passwords.current, 
        newPassword: passwords.new 
      });
      addAlert("success", "Mot de passe modifié avec succès");
      setIsPassModalOpen(false);
      setPasswords({ current: '', new: '' });
    } catch (error: any) {
      addAlert("error", error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-6">Chargement...</p>;
  if (!user) return <p className="p-6 text-destructive">Impossible de récupérer les données.</p>;

  const formatDate = (iso: string | undefined) => (iso ? new Date(iso).toLocaleDateString('fr-FR') : '-');

  // Définition simplifiée pour savoir si c'est un administrateur
  const isAdmin = user.role !== 'user';

  return (
    <div className="p-6 space-y-6">
      {/* Alertes Animées */}
      <div className="fixed top-4 right-4 z-[100] space-y-3 w-full max-w-sm">
        <AnimatePresence>
          {alerts.map((alert) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              className={`flex items-center justify-between p-4 rounded-xl border shadow-lg ${getAlertStyle(alert.type)}`}
            >
              <p className="text-sm font-medium">{alert.message}</p>
              <button onClick={() => removeAlert(alert.id)} className="ml-4 hover:opacity-70 transition-opacity">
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
          /* MASQUER LE BOUTON MODIFIER POUR LE ROLE USER */
          isAdmin && (
            <Button variant="outline" className="gap-2" onClick={() => {
              setEditName(user.name);
              setEditCompanyName(organization?.name || '');
              setIsModalOpen(true);
            }}>
              <Edit className="w-4 h-4" /> Modifier
            </Button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profil & Organisation */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-card">
            <CardContent className="p-6 flex flex-col lg:flex-row gap-6 items-center">
              <div className="w-32 h-32 rounded-full bg-primary/10 flex items-center justify-center text-3xl font-bold text-primary">
                {user.name.split(' ').map((n) => n[0]).join('')}
              </div>
              <div className="flex-1 space-y-2 text-center lg:text-left">
                <h2 className="text-xl font-semibold">{user.name}</h2>
                <p className="text-sm text-muted-foreground uppercase tracking-wide font-medium">{user.role}</p>
                <div className="flex flex-col sm:flex-row sm:gap-6 mt-4 items-center lg:items-start">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Mail className="w-4 h-4" /><span>{user.email}</span></div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Calendar className="w-4 h-4" /><span>Inscrit le {formatDate(user.createdAt)}</span></div>
                </div>
              </div>
            </CardContent>
          </Card>

          {organization ? (
            <Card className="shadow-card">
              <CardHeader><CardTitle>Organisation</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Briefcase className="w-4 h-4" />
                  <span>Nom : {organization.name}</span>
                </div>
                
                {/* CES INFORMATIONS SONT CACHÉES POUR LE RÔLE USER */}
                {isAdmin && (
                  <>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CreditCard className="w-4 h-4" />
                      <span>Plan : {organization.plan}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <User className="w-4 h-4" />
                      <span>Nombre d'utilisateurs : {organization.usersCount}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>Abonnement du {formatDate(organization.subscriptionStart)} au {formatDate(organization.subscriptionEnd)}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ) : (
            <p className="text-sm text-muted-foreground">Aucune organisation associée.</p>
          )}
        </div>

        {/* Actions Rapides */}
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader><CardTitle>Actions rapides</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full gap-2" onClick={() => setIsPassModalOpen(true)}>
                <Lock className="w-4 h-4" /> Changer le mot de passe
              </Button>
              {isAdmin && (
                <Button variant="destructive" className="w-full gap-2" onClick={() => addAlert("warning", "Fonction de suppression restreinte")}>
                  <User className="w-4 h-4" /> Supprimer le compte
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Button variant="ghost" onClick={() => navigate(-1)}>Retour</Button>

      {/* MODAL MODIFIER PROFIL - ACCESSIBLE UNIQUEMENT AUX ADMINS */}
      {isModalOpen && isAdmin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-lg p-6 w-full max-w-md space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold">Modifier le profil</h2>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Nom</label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full border p-2 rounded" />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Nom de l'entreprise</label>
              <input type="text" value={editCompanyName} onChange={(e) => setEditCompanyName(e.target.value)} className="w-full border p-2 rounded" />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>Annuler</Button>
              <Button onClick={handleSaveProfile} disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHANGER PASSWORD - ACCESSIBLE À TOUS */}
      {isPassModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]" onClick={() => setIsPassModalOpen(false)}>
          <div className="bg-white rounded-lg p-6 w-full max-w-md space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold">Changer le mot de passe</h2>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Mot de passe actuel</label>
              <input 
                type="password" 
                readOnly
                onFocus={(e) => e.target.removeAttribute('readonly')}
                autoComplete="one-time-code"
                value={passwords.current} 
                onChange={(e) => setPasswords({...passwords, current: e.target.value})} 
                className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-primary" 
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Nouveau mot de passe</label>
              <input 
                type="password" 
                readOnly
                onFocus={(e) => e.target.removeAttribute('readonly')}
                autoComplete="new-password"
                value={passwords.new} 
                onChange={(e) => setPasswords({...passwords, new: e.target.value})} 
                className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-primary" 
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => {
                setIsPassModalOpen(false);
                setPasswords({ current: '', new: '' });
              }} disabled={saving}>Annuler</Button>
              <Button onClick={handleChangePassword} disabled={saving}>{saving ? 'Mise à jour...' : 'Mettre à jour'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}