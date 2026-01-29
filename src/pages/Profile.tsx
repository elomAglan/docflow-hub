import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, X, Lock, ShieldCheck, Building2, User } from 'lucide-react';
import { profileService, UserProfile, OrganizationProfile } from '@/services/profile.service';
import { authService } from '@/services/authService';
import { motion, AnimatePresence } from 'framer-motion';

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<any[]>([]);
  
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', new: '' });
  const [saving, setSaving] = useState(false);

  const addAlert = (type: 'success' | 'error', message: string) => {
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

  const roleName = user?.role?.name || 'Utilisateur';

  const handleChangePassword = async () => {
    if (!passwords.current || !passwords.new) return addAlert("error", "Veuillez remplir tous les champs");
    if (passwords.new.length < 6) return addAlert("error", "Le nouveau mot de passe doit faire au moins 6 caractères");

    try {
      setSaving(true);
      // On s'assure que profileService envoie bien currentPassword et newPassword
      await profileService.changePassword(passwords.current, passwords.new);
      addAlert("success", "Mot de passe modifié avec succès");
      setIsPassModalOpen(false);
      setPasswords({ current: '', new: '' });
    } catch (e: any) {
      // On affiche le message précis de l'API s'il existe
      addAlert("error", e.response?.data?.message || e.message || "Erreur lors de la modification");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse text-slate-400 font-medium">Chargement du profil...</div>;
  if (!user) return null;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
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
        title="Paramètres du compte" 
        description="Consultez vos informations professionnelles et gérez votre sécurité." 
      />

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Bannière Profil (Lecture seule) */}
          <Card className="overflow-hidden border-none shadow-sm bg-white">
            <CardContent className="p-8 flex flex-col sm:flex-row items-center gap-6 bg-gradient-to-br from-slate-50 to-white border border-slate-100 rounded-xl">
              <div className="w-20 h-20 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-3xl font-bold shadow-lg">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-center sm:text-left">
                <h2 className="text-2xl font-extrabold text-slate-900">{user.name}</h2>
                <div className="flex items-center justify-center sm:justify-start gap-2 mt-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest">
                    {roleName}
                  </span>
                  <span className="text-slate-400 text-sm">•</span>
                  <span className="text-slate-500 text-sm font-medium">{organization?.name || "Sans organisation"}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Informations détaillées */}
          <Card>
            <CardHeader><CardTitle className="text-lg">Informations d'identité</CardTitle></CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-8">
              <div className="space-y-1.5">
                <p className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <User className="w-3 h-3" /> Nom complet
                </p>
                <p className="text-sm font-semibold text-slate-700 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 cursor-not-allowed">
                  {user.name}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <Mail className="w-3 h-3" /> Adresse Email
                </p>
                <p className="text-sm font-semibold text-slate-700 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 cursor-not-allowed">
                  {user.email}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <ShieldCheck className="w-3 h-3" /> Rôle
                </p>
                <p className="text-sm font-semibold text-slate-700 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 cursor-not-allowed">
                  {roleName}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <Building2 className="w-3 h-3" /> Organisation
                </p>
                <p className="text-sm font-semibold text-slate-700 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 cursor-not-allowed">
                  {organization?.name || "N/A"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Section Sécurité modifiable */}
        <div className="space-y-6">
          <Card className="border-blue-100 shadow-md shadow-blue-50/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-blue-700">
                <Lock className="w-5 h-5" /> Sécurité
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Pour modifier vos informations personnelles, veuillez contacter votre administrateur système.
              </p>
              <Button 
                onClick={() => setIsPassModalOpen(true)} 
                className="w-full gap-3 bg-blue-600 hover:bg-blue-700 shadow-sm transition-all active:scale-95 py-6"
              >
                <Lock className="w-4 h-4" /> Modifier le mot de passe
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* MODAL PASSWORD */}
      <AnimatePresence>
        {isPassModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl border border-slate-100"
            >
              <div className="mb-6 text-center">
                <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <Lock className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Changer de mot de passe</h3>
                <p className="text-sm text-slate-500 mt-1">Sécurisez l'accès à votre espace de travail.</p>
              </div>
              
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1 tracking-wider">Ancien mot de passe</label>
                  <Input 
                    type="password" 
                    placeholder="Saisissez votre mot de passe actuel" 
                    value={passwords.current} 
                    onChange={(e) => setPasswords({...passwords, current: e.target.value})} 
                    className="h-12 rounded-xl bg-slate-50/50" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1 tracking-wider">Nouveau mot de passe</label>
                  <Input 
                    type="password" 
                    placeholder="Minimum 6 caractères" 
                    value={passwords.new} 
                    onChange={(e) => setPasswords({...passwords, new: e.target.value})} 
                    className="h-12 rounded-xl bg-slate-50/50" 
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 mt-10">
                <Button 
                  onClick={handleChangePassword} 
                  disabled={saving} 
                  className="w-full h-12 rounded-xl bg-slate-900 hover:bg-black text-white font-bold"
                >
                  {saving ? "Mise à jour..." : "Confirmer le changement"}
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={() => {
                    setIsPassModalOpen(false);
                    setPasswords({ current: '', new: '' });
                  }} 
                  className="w-full h-12 rounded-xl font-medium text-slate-500"
                >
                  Annuler
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}