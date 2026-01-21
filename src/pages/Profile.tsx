import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Edit, Mail, CreditCard, X, Lock, AlertTriangle } from 'lucide-react';
import { profileService, UserProfile, OrganizationProfile } from '@/services/profile.service';
import { authService } from '@/services/authService';
import { motion, AnimatePresence } from 'framer-motion';

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<any[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCompanyName, setEditCompanyName] = useState('');
  const [passwords, setPasswords] = useState({ current: '', new: '' });
  const [saving, setSaving] = useState(false);

  const addAlert = (type: 'success' | 'error' | 'warning', message: string) => {
    const id = Date.now();
    setAlerts(prev => [...prev, { id, type, message }]);
    setTimeout(() => setAlerts(prev => prev.filter(a => a.id !== id)), 5000);
  };

  const fetchData = async () => {
    try {
      const res = await profileService.getProfile();
      setUser(res.user);
      setOrganization(res.organization);
    } catch (err: any) {
      addAlert("error", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authService.isLoggedIn()) { navigate('/login'); return; }
    fetchData();
  }, [navigate]);

  const formatDate = (date?: string | Date | null) => {
    if (!date) return 'Indéfini';
    const d = new Date(date);
    if (isNaN(d.getTime())) return "Date non définie";
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  // --- Logique de détection Abonnement ---
  const getSubscriptionDetails = () => {
    if (!organization) return null;

    const now = new Date();
    const subStart = organization.subscriptionStart ? new Date(organization.subscriptionStart) : null;
    const subEnd = organization.subscriptionEnd ? new Date(organization.subscriptionEnd) : null;
    
    // Si subscriptionEnd est null, c'est indéfini donc ACTIF.
    // Sinon, on compare la date de fin avec maintenant.
    const isActive = subEnd === null || subEnd > now;

    // Calcul des jours restants (retourne null si infini)
    // Math.max(0, ...) empêche d'avoir des jours négatifs
    const daysLeft = subEnd 
      ? Math.max(0, Math.ceil((subEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))) 
      : null;

    // Calcul de la durée totale de la période (pour la barre de progression)
    // Si infini, on peut mettre 0 ou null, la logique d'affichage gérera le 100%
    const totalDuration = subStart && subEnd 
      ? Math.ceil((subEnd.getTime() - subStart.getTime()) / (1000 * 60 * 60 * 24)) 
      : 0;

    return {
      subStart,
      subEnd,
      isActive,
      daysLeft,
      totalDuration
    };
  };

  const sub = getSubscriptionDetails();
  const roleName = user?.role?.name || 'Utilisateur';
  const isAdmin = roleName === 'ADMIN' || roleName === 'SUPER_ADMIN';

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const updatedUser = await profileService.updateProfile({ name: editName });
      setUser(updatedUser);
      
      if (organization && editCompanyName !== organization.name) {
        const updatedOrg = await profileService.updateOrganization({ name: editCompanyName });
        setOrganization(updatedOrg);
      }
      addAlert("success", "Profil mis à jour");
      setIsModalOpen(false);
    } catch (e: any) {
      addAlert("error", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      setSaving(true);
      await profileService.changePassword(passwords.current, passwords.new);
      addAlert("success", "Mot de passe modifié");
      setIsPassModalOpen(false);
      setPasswords({ current: '', new: '' });
    } catch (e: any) {
      addAlert("error", e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse">Chargement...</div>;
  if (!user) return null;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Notifications */}
      <div className="fixed top-6 right-6 z-[200] space-y-3 w-80">
        <AnimatePresence>
          {alerts.map(a => (
            <motion.div key={a.id} initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 50, opacity: 0 }}
              className={`p-4 rounded-xl shadow-lg border flex justify-between items-center ${
                a.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
              <span className="text-sm font-medium">{a.message}</span>
              <X className="w-4 h-4 cursor-pointer opacity-50" onClick={() => setAlerts(prev => prev.filter(i => i.id !== a.id))} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <PageHeader 
        title="Paramètres" 
        description="Gérez vos informations personnelles et votre abonnement" 
        actions={isAdmin && (
          <Button onClick={() => { setEditName(user.name); setEditCompanyName(organization?.name || ''); setIsModalOpen(true); }} variant="outline" className="gap-2">
            <Edit className="w-4 h-4" /> Modifier le profil
          </Button>
        )}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-8 flex items-center gap-6">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-3xl font-bold border border-primary/20">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-slate-900">{user.name}</h2>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-black uppercase text-slate-500 border">{roleName}</span>
                </div>
                <p className="text-muted-foreground flex items-center gap-2"><Mail className="w-4 h-4" /> {user.email}</p>
              </div>
            </CardContent>
          </Card>

          {organization && sub && (
            <Card className={`border-t-4 ${sub.isActive ? 'border-t-emerald-500' : 'border-t-rose-500'}`}>
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    Abonnement {organization.plan?.name}
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    sub.isActive ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-rose-100 text-rose-700 border-rose-200'
                  }`}>
                    {sub.isActive ? 'ACTIF' : 'EXPIRÉ'}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Début</p>
                    <p className="text-sm font-medium">{formatDate(sub.subStart)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">
                      Fin / Renouvellement
                    </p>
                    {/* Affiche "Indéfini" si subEnd est null */}
                    <p className="text-sm font-medium">
                      {sub.subEnd ? formatDate(sub.subEnd) : "Indéfini"}
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex justify-between text-[10px] mb-2 font-bold uppercase text-muted-foreground">
                    <span>État du cycle</span>
                    <span>
                      {sub.subEnd === null 
                          ? "Durée illimitée" 
                          : (sub.isActive ? `${sub.daysLeft} jours restants` : "Expiré")
                      }
                    </span>
                  </div>
                  
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden border">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ 
                        // Si subEnd existe et qu'il y a une durée définie, on calcule le %, sinon 100%
                        width: `${sub.subEnd !== null && sub.totalDuration > 0 && sub.daysLeft !== null
                          ? (sub.daysLeft / sub.totalDuration) * 100 
                          : 100}%` 
                      }}
                      className={`h-full ${sub.isActive ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Lock className="w-5 h-5" /> Sécurité</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={() => setIsPassModalOpen(true)} className="w-full justify-start gap-3" variant="outline"><Lock className="w-4 h-4" /> Modifier le mot de passe</Button>
              <div className="pt-4 border-t">
                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-3">Zone de danger</p>
                <Button variant="ghost" className="w-full justify-start gap-3 text-destructive hover:bg-rose-50"><AlertTriangle className="w-4 h-4" /> Supprimer le compte</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* MODAL EDIT PROFIL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
              <h3 className="text-xl font-bold mb-4">Mettre à jour</h3>
              <div className="space-y-4">
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Votre nom" />
                {isAdmin && <Input value={editCompanyName} onChange={(e) => setEditCompanyName(e.target.value)} placeholder="Nom entreprise" />}
              </div>
              <div className="flex justify-end gap-3 mt-8">
                <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Annuler</Button>
                <Button onClick={handleSaveProfile} disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL PASSWORD */}
      <AnimatePresence>
        {isPassModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><Lock className="w-5 h-5 text-primary" /> Sécurité</h3>
              <div className="space-y-4">
                <Input type="password" placeholder="Mot de passe actuel" value={passwords.current} onChange={(e) => setPasswords({...passwords, current: e.target.value})} />
                <Input type="password" placeholder="Nouveau mot de passe" value={passwords.new} onChange={(e) => setPasswords({...passwords, new: e.target.value})} />
              </div>
              <div className="flex justify-end gap-3 mt-8">
                <Button variant="ghost" onClick={() => setIsPassModalOpen(false)}>Annuler</Button>
                <Button onClick={handleChangePassword} disabled={saving} className="bg-primary">{saving ? "Mise à jour..." : "Confirmer"}</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}