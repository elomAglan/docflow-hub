import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Save, 
  Loader2, 
  ArrowRight,
  ShieldCheck,
  Building2,
  Phone,
  MapPin,
  Database,
  Globe2
} from 'lucide-react';

import { companiesService, Company } from '@/services/companies.service';
import { DashboardService } from '@/services/Dashboard.service';
import { authService } from '@/services/authService';

const formatBytes = (bytes: number) => {
  if (!bytes) return '0 Go';
  return `${(bytes / (1024 ** 3)).toFixed(1)} Go`;
};

export default function Settings() {
  const { toast } = useToast();
  const [company, setCompany] = useState<Company | null>(null);
  const [storageUsed, setStorageUsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState([]);
  const [showPlans, setShowPlans] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    companyType: '',
    country: '',
    city: '',
    phonePrimary: '',
    phoneSecondary: ''
  });

  const loadAllData = async () => {
    try {
      const companyData = await companiesService.getMyCompany();
      setCompany(companyData);
      setFormData({
        name: companyData.name || '',
        companyType: companyData.companyType || '',
        country: companyData.country || '',
        city: companyData.city || '',
        phonePrimary: companyData.phonePrimary || '',
        phoneSecondary: companyData.phoneSecondary || ''
      });

      const user = authService.getUser();
      if (user?.company?.id) {
        const dashData = await DashboardService.getCompanyDashboard(user.company.id);
        setStorageUsed(dashData.stats.storageUsed);
      }

      const plansRes = await fetch('http://localhost:3000/plans');
      setPlans(await plansRes.json());
    } catch (error) {
      toast({ variant: "destructive", title: "Erreur réseau" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAllData(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...formData,
        phoneSecondary: formData.phoneSecondary || undefined
      };
      const updated = await companiesService.updateMyCompany(payload);
      
      // On met d'abord à jour l'objet complet pour l'UI globale
      setCompany(prev => ({ ...prev, ...updated }));
      
      // On force la resynchronisation du formulaire pour éviter le "retour à zéro"
      setFormData({
        name: updated.name || '',
        companyType: updated.companyType || '',
        country: updated.country || '',
        city: updated.city || '',
        phonePrimary: updated.phonePrimary || '',
        phoneSecondary: updated.phoneSecondary || ''
      });

      toast({ title: "Modifications enregistrées avec succès" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Erreur de sauvegarde" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-[#fafafa]">
      <div className="flex flex-col items-center gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        <span className="text-xs font-medium text-slate-400">Initialisation...</span>
      </div>
    </div>
  );

  const storageLimit = company?.plan.storageLimit || 0;
  const storagePct = Math.min((storageUsed / storageLimit) * 100, 100);

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      <div className="max-w-[900px] mx-auto pt-16 px-8 pb-32">
        
        {/* HEADER AREA */}
        <div className="flex items-end justify-between mb-16 border-b border-slate-200/60 pb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Espace de travail</span>
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950">Settings</h1>
          </div>
          <Button 
            onClick={handleSave} 
            disabled={saving} 
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-8 shadow-indigo-200 shadow-xl transition-all active:scale-95 h-11"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Sauvegarder
          </Button>
        </div>

        <div className="space-y-12">
          
          {/* SECTION 1: CORE IDENTITY (BENTO STYLE) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-[2rem] border border-slate-200/50 shadow-sm space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                  <Building2 size={20} />
                </div>
                <h3 className="font-bold text-lg tracking-tight">Organisation</h3>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Nom légal</Label>
                  <Input 
                    value={formData.name} 
                    onChange={e => setFormData({...formData, name: e.target.value})} 
                    className="h-11 rounded-xl bg-slate-50 border-transparent focus:bg-white focus:border-indigo-100 transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Secteur</Label>
                  <Input value={formData.companyType} onChange={e => setFormData({...formData, companyType: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-transparent transition-all" />
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2rem] border border-slate-200/50 shadow-sm space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold">
                  <Phone size={20} />
                </div>
                <h3 className="font-bold text-lg tracking-tight">Contact</h3>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Ligne Directe</Label>
                  <Input value={formData.phonePrimary} onChange={e => setFormData({...formData, phonePrimary: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-transparent transition-all" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Ligne Secondaire</Label>
                  <Input value={formData.phoneSecondary} onChange={e => setFormData({...formData, phoneSecondary: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-transparent transition-all" />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: LOCATION (FULL WIDTH) */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200/50 shadow-sm">
             <div className="flex items-center gap-3 mb-8">
                <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 font-bold">
                  <Globe2 size={20} />
                </div>
                <h3 className="font-bold text-lg tracking-tight">Siège Social</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Pays</Label>
                  <Input value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-transparent transition-all" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Ville</Label>
                  <Input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-transparent transition-all" />
                </div>
              </div>
          </div>

          {/* SECTION 3: STATUS (MODERN INFOGRAPHIC) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-8 bg-slate-950 rounded-[2rem] p-8 text-white flex flex-col justify-between min-h-[220px]">
              <div className="flex justify-between items-start">
                <Database className="text-indigo-400 w-6 h-6" />
                <span className="text-[10px] font-black uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full">Cloud Usage</span>
              </div>
              <div>
                <div className="text-4xl font-light mb-4">
                  {formatBytes(storageUsed)} <span className="text-slate-500 text-lg">/ {formatBytes(storageLimit)}</span>
                </div>
                <Progress value={storagePct} className="h-1 bg-white/10 [&>div]:bg-indigo-500" />
              </div>
            </div>

            <div className="md:col-span-4 bg-indigo-600 rounded-[2rem] p-8 text-white flex flex-col justify-between shadow-indigo-200 shadow-2xl">
              <div>
                <ShieldCheck className="w-6 h-6 mb-4 opacity-80" />
                <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Plan Actuel</p>
                <h4 className="text-2xl font-bold">{company?.plan.name}</h4>
              </div>
              
              {/* BOUTON CHANGER : SANS EFFET DE SURVOL (HOVER) */}
              <Button 
                variant="ghost" 
                className="mt-6 w-full rounded-2xl bg-white/10 hover:bg-white/10 text-white border border-white/10 font-bold text-xs uppercase tracking-tighter transition-none" 
                onClick={() => setShowPlans(true)}
              >
                Changer de forfait <ArrowRight className="ml-2 w-3 h-3 text-indigo-300" />
              </Button>
            </div>
          </div>

        </div>
      </div>

      {/* MODAL PLANS GLASSMORPHISM STYLE */}
      <Dialog open={showPlans} onOpenChange={setShowPlans}>
        <DialogContent className="max-w-[480px] p-2 bg-white/80 backdrop-blur-xl border-white shadow-2xl rounded-[2.5rem]">
          <div className="p-8">
            <DialogHeader className="mb-8">
              <DialogTitle className="text-2xl font-bold tracking-tight">Abonnements</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {plans.map((p: any) => (
                <div 
                  key={p.id}
                  className={`flex items-center justify-between p-5 rounded-3xl border transition-all ${
                    company?.plan.id === p.id 
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-indigo-200 shadow-lg' 
                    : 'bg-white border-slate-100 hover:border-indigo-100'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">{p.name}</p>
                    <p className={`text-[11px] ${company?.plan.id === p.id ? 'text-indigo-200' : 'text-slate-400'}`}>
                      {p.maxUsers} utilisateurs • {formatBytes(p.storageLimit)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-lg">{p.monthlyPrice}€</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}