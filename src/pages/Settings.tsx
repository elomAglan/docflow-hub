import { useEffect, useState, useCallback, useMemo } from 'react';
import type { Plan } from "@/types/plan";
import { plansService } from "@/services/plan.service";
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Save,
  Loader2,
  Building2,
  Phone,
  Database,
  ShieldCheck,
  ChevronRight,
  CreditCard,
  MapPin,
  Layers
} from 'lucide-react';

import { companiesService, Company } from '@/services/companies.service';
import { DashboardService } from '@/services/Dashboard.service';
import { authService } from '@/services/authService';
import { toast } from "sonner";

/* =====================================================
    HELPERS DE FORMATTAGE (SYNCHRO DASHBOARD)
===================================================== */
const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes || bytes <= 0) return '0 Octets';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go', 'To'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export default function Settings() {
  const [company, setCompany] = useState<Company | null>(null);
  const [storageUsed, setStorageUsed] = useState(0); // En Octets
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [showPlans, setShowPlans] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    companyType: '',
    country: '',
    city: '',
    phonePrimary: '',
    phoneSecondary: ''
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Charger les infos de l'entreprise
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

      // 2. Charger les stats réelles (Octets) via DashboardService
      const user = authService.getUser();
      const cId = companyData.id || user?.company?.id;
      if (cId) {
        const dash = await DashboardService.getCompanyDashboard(cId);
        setStorageUsed(dash.stats.storageUsed);
      }

      // 3. Charger les plans
      setPlans(await plansService.getPlans());
    } catch (err) {
      toast.error("Erreur de synchronisation des données");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* =====================================================
      CALCULS DE STOCKAGE (LOGIQUE ROBUSTE)
  ===================================================== */
  const storageMetrics = useMemo(() => {
    // On essaie de trouver la limite (soit direct, soit dans plan)
    // Note : On gère si la limite est en Go (nombre simple) ou Octets (grand nombre)
    const limitValue = company?.plan?.storageLimit || (company?.plan as { limit?: number } | undefined)?.limit || 0;
    
    // Si la limite est < 1000000, on considère que c'est des Go, on convertit en Octets pour le calcul
    const limitInBytes = limitValue < 1000000 ? limitValue * Math.pow(1024, 3) : limitValue;
    
    const usedInBytes = storageUsed || 0;
    const pct = limitInBytes > 0 ? (usedInBytes / limitInBytes) * 100 : 0;

    return {
      usedFormatted: formatBytes(usedInBytes),
      limitFormatted: formatBytes(limitInBytes),
      percentage: Math.min(pct, 100)
    };
  }, [company, storageUsed]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...formData,
        phoneSecondary: formData.phoneSecondary || undefined
      };
      const updated = await companiesService.updateMyCompany(payload);
      setCompany(prev => (prev ? { ...prev, ...updated } : updated));
      toast.success("Paramètres mis à jour avec succès");
    } catch (err) {
      toast.error("Échec de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/50">
        <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
      </div>
    );
  }

  return (
    <div className="min-h-full p-6 lg:p-10 bg-slate-50/50 space-y-8">

      {/* HEADER ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          title="Paramètres"
          description="Gérez l'identité de votre entreprise et votre consommation."
        />
        <Button 
          onClick={handleSave} 
          disabled={saving} 
          className="bg-slate-900 hover:bg-black text-white h-12 px-8 rounded-xl shadow-lg transition-all"
        >
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Enregistrer les modifications
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">

        {/* SECTION GAUCHE : FORMULAIRES */}
        <div className="lg:col-span-8 space-y-6">

        {/* Carte Organisation */}
<Card className="p-8 border-none shadow-sm rounded-2xl bg-white">
  <div className="flex items-center gap-4 mb-8">
    <div className="p-3 bg-slate-100 text-slate-900 rounded-xl">
      <Building2 size={20} />
    </div>
    <div>
      <h3 className="font-bold text-base text-slate-900 tracking-tight">Profil de l'organisation</h3>
      <p className="text-xs text-slate-400 font-medium">Informations légales et métier</p>
    </div>
  </div>

  {/* BLOC ID COPIABLE */}
  {company?.id && (
    <div
      onClick={() => {
        navigator.clipboard.writeText(company.id);
        toast.success("ID copié : " + company.id);
      }}
      className="flex flex-col items-start cursor-pointer bg-slate-50/50 p-2 rounded-xl mb-4 border border-slate-200 hover:scale-[1.02] transition-all"
    >
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
        ID ENTREPRISE
      </span>
      <code className="text-[11px] font-mono font-bold text-slate-900">
        {company.id}
      </code>
    </div>
  )}

  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    <div className="space-y-2">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nom de l'entité</label>
      <Input
        value={formData.name}
        onChange={e => setFormData({ ...formData, name: e.target.value })}
        className="h-12 bg-slate-50 border-none rounded-xl focus-visible:ring-1 focus-visible:ring-slate-200"
      />
    </div>
    <div className="space-y-2">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Secteur d'activité</label>
      <Input
        value={formData.companyType}
        onChange={e => setFormData({ ...formData, companyType: e.target.value })}
        className="h-12 bg-slate-50 border-none rounded-xl focus-visible:ring-1 focus-visible:ring-slate-200"
      />
    </div>
  </div>
</Card>

          {/* Carte Localisation */}
          <Card className="p-8 border-none shadow-sm rounded-2xl bg-white">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 bg-slate-100 text-slate-900 rounded-xl">
                <MapPin size={20} />
              </div>
              <h3 className="font-bold text-base text-slate-900 tracking-tight">Coordonnées et contact</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Pays</label>
                <Input
                  placeholder="ex: France"
                  value={formData.country}
                  onChange={e => setFormData({ ...formData, country: e.target.value })}
                  className="h-12 bg-slate-50 border-none rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Ville</label>
                <Input
                  placeholder="ex: Paris"
                  value={formData.city}
                  onChange={e => setFormData({ ...formData, city: e.target.value })}
                  className="h-12 bg-slate-50 border-none rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Téléphone Direct</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-4 w-4 h-4 text-slate-300" />
                  <Input
                    value={formData.phonePrimary}
                    onChange={e => setFormData({ ...formData, phonePrimary: e.target.value })}
                    className="h-12 pl-12 bg-slate-50 border-none rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Ligne Secondaire</label>
                <Input
                  value={formData.phoneSecondary}
                  onChange={e => setFormData({ ...formData, phoneSecondary: e.target.value })}
                  className="h-12 bg-slate-50 border-none rounded-xl"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* SECTION DROITE : ABONNEMENT & STATS */}
        <div className="lg:col-span-4 space-y-6">

          {/* Carte Plan */}
          <Card className="p-8 border-none shadow-xl rounded-[2rem] bg-slate-900 text-white relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl" />
            <div className="flex justify-between items-start mb-10">
              <div className="p-3 bg-white/10 rounded-2xl">
                <ShieldCheck size={24} className="text-blue-400" />
              </div>
              <Badge className="bg-blue-500 text-[9px] font-black border-none px-3 py-1">ACTIF</Badge>
            </div>

            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">Offre souscrite</p>
            <h4 className="text-3xl font-black mt-2 mb-8 tracking-tighter">
              {company?.plan?.name || 'Standard'}
            </h4>

            <Button
              onClick={() => setShowPlans(true)}
              className="w-full bg-white/10 hover:bg-white text-white hover:text-slate-900 h-12 rounded-2xl font-bold transition-all border-none"
            >
              Gérer l'abonnement
              <ChevronRight className="ml-2 w-4 h-4" />
            </Button>
          </Card>

          {/* Carte Stockage Dynamique */}
          <Card className="p-8 border-none shadow-sm rounded-2xl bg-white">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-slate-400" />
                <span className="font-bold text-sm text-slate-900 uppercase tracking-tight">Espace Cloud</span>
              </div>
              <span className="text-xs font-black text-blue-600">
                {storageMetrics.percentage < 0.01 && storageUsed > 0 ? '< 0.01' : storageMetrics.percentage.toFixed(2)}%
              </span>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="text-3xl font-black text-slate-900 tracking-tighter">
                    {storageMetrics.usedFormatted}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">Consommés</span>
                </div>
                <div className="text-right flex flex-col items-end">
                   <span className="text-sm font-bold text-slate-600">
                    {storageMetrics.limitFormatted}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase mt-1">Capacité</span>
                </div>
              </div>

              <Progress value={storageMetrics.percentage} className="h-2.5 bg-slate-100 [&>div]:bg-slate-900" />
            </div>
          </Card>

          {/* Note Paiement */}
          <div className="p-6 rounded-2xl bg-blue-50/50 border border-blue-100 flex gap-4 items-center">
            <div className="p-2 bg-white rounded-xl shadow-sm">
              <CreditCard className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-[11px] font-black text-slate-900 uppercase tracking-tight">Paiement Sécurisé</p>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                Facturation Stripe • Prochain prélèvement le 01/{new Date().getMonth() + 2}
              </p>
            </div>
          </div>
        </div>
      </div>

{/* MODAL PLANS - CORRIGÉ AVEC DÉPARTEMENTS */}
      <Dialog open={showPlans} onOpenChange={setShowPlans}>
        <DialogContent className="max-w-md border-none rounded-[2.5rem] p-0 overflow-hidden shadow-2xl bg-white">
          <div className="p-10">
            <DialogHeader className="mb-8 text-center">
              <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-slate-900">
                Changer d'offre
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              {plans.map(p => {
                const isCurrent = company?.plan?.id === p.id;
                
                // Gestion de l'affichage du stockage
                const displayLimit = typeof p.storageLimit === 'number' && p.storageLimit < 10000 
                  ? `${p.storageLimit} GO` 
                  : formatBytes(p.storageLimit).toUpperCase();

                return (
                  <div
                    key={p.id}
                    className={`p-5 rounded-2xl border-2 transition-all flex justify-between items-center ${
                      isCurrent 
                        ? 'bg-blue-50/50 border-blue-600' 
                        : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="font-black text-sm uppercase text-slate-900 tracking-tight">
                        {p.name}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase flex flex-wrap gap-1">
                        <span>{p.maxUsers || '∞'} USERS</span>
                        <span className="text-slate-200">•</span>
                        <span>{p.maxDepartments || '0'} DEPTS</span>
                        <span className="text-slate-200">•</span>
                        <span>{displayLimit}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-slate-900 text-lg">
                        {p.monthlyPrice}€
                        <span className="text-[10px] text-slate-400 lowercase font-medium">/m</span>
                      </p>
                      {isCurrent && (
                        <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest block mt-0.5">
                          Actuel
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <Button 
              className="w-full mt-10 h-14 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold uppercase text-xs tracking-widest shadow-lg shadow-slate-200 transition-all active:scale-[0.98]" 
              onClick={() => setShowPlans(false)}
            >
              Fermer la sélection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}                           