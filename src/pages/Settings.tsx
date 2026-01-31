import { useEffect, useState, useCallback } from 'react';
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
  MapPin
} from 'lucide-react';

import { companiesService, Company } from '@/services/companies.service';
import { DashboardService } from '@/services/Dashboard.service';
import { authService } from '@/services/authService';
import { toast } from "sonner";

const formatBytes = (bytes: number) => {
  if (!bytes) return '0 Go';
  return `${(bytes / (1024 ** 3)).toFixed(1)} Go`;
};

export default function Settings() {
  const [company, setCompany] = useState<Company | null>(null);
  const [storageUsed, setStorageUsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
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
        const dash = await DashboardService.getCompanyDashboard(user.company.id);
        setStorageUsed(dash.stats.storageUsed);
      }

      const res = await fetch('http://localhost:3000/plans');
      if (res.ok) setPlans(await res.json());
    } catch {
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...formData,
        phoneSecondary: formData.phoneSecondary || undefined
      };
      const updated = await companiesService.updateMyCompany(payload);
      setCompany(prev => (prev ? { ...prev, ...updated } : updated));
      toast.success("Paramètres enregistrés");
    } catch {
      toast.error("Échec de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
      </div>
    );
  }

  const storageLimit = company?.plan.storageLimit || 0;
  const storagePct = Math.min((storageUsed / storageLimit) * 100, 100);

  return (
    <div className="min-h-full p-6 bg-muted/30 space-y-8">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <PageHeader
          title="Paramètres"
          description="Gestion de l'organisation et de l'abonnement"
        />
        <Button onClick={handleSave} disabled={saving} className="gap-2 h-11 px-8 bg-slate-900 hover:bg-black text-white rounded-xl">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Enregistrer
        </Button>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">

        {/* COLONNE GAUCHE */}
        <div className="lg:col-span-8 space-y-6">

          {/* Organisation */}
          <Card className="p-6 border-muted shadow-sm rounded-2xl bg-card">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-muted">
              <div className="p-2 bg-slate-100 text-slate-900 rounded-xl">
                <Building2 size={18} />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-tight text-slate-900">
                  Organisation
                </h3>
                <p className="text-xs text-muted-foreground">
                  Informations générales
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Nom
                </label>
                <Input
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="h-11 bg-slate-50 border-none rounded-xl focus-visible:ring-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Type
                </label>
                <Input
                  value={formData.companyType}
                  onChange={e => setFormData({ ...formData, companyType: e.target.value })}
                  className="h-11 bg-slate-50 border-none rounded-xl focus-visible:ring-slate-900"
                />
              </div>
            </div>
          </Card>

          {/* Coordonnées */}
          <Card className="p-6 border-muted shadow-sm rounded-2xl bg-card">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-muted">
              <div className="p-2 bg-slate-100 text-slate-900 rounded-xl">
                <MapPin size={18} />
              </div>
              <h3 className="font-bold text-sm uppercase tracking-tight text-slate-900">
                Coordonnées
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <Input
                  placeholder="Pays"
                  value={formData.country}
                  onChange={e => setFormData({ ...formData, country: e.target.value })}
                  className="h-11 bg-slate-50 border-none rounded-xl focus-visible:ring-slate-900"
                />
                <Input
                  placeholder="Ville"
                  value={formData.city}
                  onChange={e => setFormData({ ...formData, city: e.target.value })}
                  className="h-11 bg-slate-50 border-none rounded-xl focus-visible:ring-slate-900"
                />
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <Phone className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Téléphone principal"
                    value={formData.phonePrimary}
                    onChange={e => setFormData({ ...formData, phonePrimary: e.target.value })}
                    className="h-11 pl-10 bg-slate-50 border-none rounded-xl focus-visible:ring-slate-900"
                  />
                </div>
                <Input
                  placeholder="Téléphone secondaire"
                  value={formData.phoneSecondary}
                  onChange={e => setFormData({ ...formData, phoneSecondary: e.target.value })}
                  className="h-11 bg-slate-50 border-none rounded-xl focus-visible:ring-slate-900"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* COLONNE DROITE */}
        <div className="lg:col-span-4 space-y-6">

          {/* Plan */}
          <Card className="p-6 border-muted shadow-sm rounded-2xl bg-card">
            <div className="flex justify-between mb-4">
              <div className="p-2 bg-slate-900 text-white rounded-xl">
                <ShieldCheck size={18} />
              </div>
              <Badge className="text-[10px] font-bold bg-slate-100 text-slate-900 hover:bg-slate-100 border-none">
                PLAN ACTIF
              </Badge>
            </div>

            <p className="text-xs text-slate-400 font-black uppercase tracking-widest">Offre actuelle</p>
            <h4 className="text-2xl font-black mb-6 text-slate-900">{company?.plan.name}</h4>

            <Button
              variant="outline"
              className="w-full justify-between text-xs font-bold rounded-xl border-slate-200 hover:bg-slate-50 h-11"
              onClick={() => setShowPlans(true)}
            >
              Changer de plan
              <ChevronRight className="w-4 h-4" />
            </Button>
          </Card>

          {/* Stockage */}
          <Card className="p-6 border-muted shadow-sm rounded-2xl bg-card">
            <div className="flex items-center gap-2 mb-6 text-slate-900">
              <Database className="w-4 h-4" />
              <h3 className="font-bold text-sm uppercase tracking-tight">Stockage Cloud</h3>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-3xl font-black text-slate-900">{formatBytes(storageUsed)}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  sur {formatBytes(storageLimit)}
                </span>
              </div>

              <Progress value={storagePct} className="h-2 bg-slate-100 [&>div]:bg-slate-900" />

              <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter text-slate-400">
                <span>Taux d'occupation</span>
                <span className="text-slate-900">{storagePct.toFixed(1)}%</span>
              </div>
            </div>
          </Card>

          {/* Paiement */}
          <div className="p-4 rounded-2xl border border-dashed border-slate-200 bg-white flex gap-3 items-center">
            <div className="p-2 bg-slate-50 rounded-lg">
              <CreditCard className="w-5 h-5 text-slate-900" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 uppercase tracking-tight">Paiement Sécurisé</p>
              <p className="text-[10px] text-slate-400 font-medium">
                Facturation mensuelle via Stripe
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL PLANS */}
      <Dialog open={showPlans} onOpenChange={setShowPlans}>
        <DialogContent className="max-w-md border-none rounded-[2rem] p-8 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tighter text-slate-900">
              Mise à niveau
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-4">
            {plans.map(p => (
              <div
                key={p.id}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex justify-between items-center ${
                  company?.plan.id === p.id
                    ? 'bg-slate-50 border-slate-900 shadow-sm'
                    : 'border-transparent bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200'
                }`}
              >
                <div>
                  <p className="font-black text-sm uppercase text-slate-900 tracking-tight">{p.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    {p.maxUsers} users • {formatBytes(p.storageLimit)}
                  </p>
                </div>
                <p className="font-black text-slate-900">{p.monthlyPrice}€</p>
              </div>
            ))}
          </div>

          <Button 
            className="w-full mt-6 h-12 bg-slate-900 hover:bg-black text-white rounded-xl font-bold uppercase text-xs" 
            onClick={() => setShowPlans(false)}
          >
            Fermer l'aperçu
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}