import { useState, useEffect } from 'react';
import type { ReactNode } from "react";
import { getErrorMessage } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { companiesService, CreateCompanyData } from '@/services/companies.service';
import { plansService } from '@/services/plan.service';
import { Plan } from '@/types/plan';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { 
  Mail, User, Building, Lock, Phone, 
  CheckCircle2, Globe, MapPin, Loader2, ArrowLeft, Layers 
} from 'lucide-react';
import { toast } from "sonner";

/** Formulaire : données de création + confirmation du mot de passe (non envoyée). */
type CompanyForm = CreateCompanyData & { adminPasswordConfirm: string };

export default function AddCompany() {
  const navigate = useNavigate();
  
  // 1. État avec les clés EXACTES de l'interface CreateCompanyData
  const [form, setForm] = useState<CompanyForm>({
    companyName: '',
    companyType: 'SARL',
    country: 'Togo',
    city: '',
    phonePrimary: '',
    phoneSecondary: '',
    adminName: '',
    adminEmail: '',
    adminPassword: '',
    adminPasswordConfirm: '', // retiré avant l'envoi
    planId: ''
  });

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);

  useEffect(() => {
    plansService.getPlans().then(data => {
      setPlans(data);
      if (data.length > 0) setForm(prev => ({ ...prev, planId: data[0].id }));
    }).finally(() => setPlansLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (form.adminPassword !== form.adminPasswordConfirm) {
      return toast.error("Les mots de passe ne correspondent pas");
    }

    setLoading(true);
    try {
      // On retire adminPasswordConfirm avant l'envoi pour ne pas polluer le payload
      const { adminPasswordConfirm: _confirm, ...payload } = form;
      
      await companiesService.createCompany(payload);
      
      toast.success("Organisation créée avec succès !");
      navigate("/entreprises");
    } catch (error) {
      // Le handleResponse de ton service renvoie déjà le message d'erreur du serveur
      toast.error(getErrorMessage(error, "Erreur de validation (400)"));
      console.error("Détails de l'erreur:", error);
    } finally { 
      setLoading(false); 
    }
  };

  const update = (key: keyof CreateCompanyData | 'adminPasswordConfirm', val: string) => 
    setForm(prev => ({ ...prev, [key]: val }));

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-10 bg-white min-h-screen text-slate-900">
      
      <div className="flex justify-between items-end border-b-2 border-slate-50 pb-8">
        <div>
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4 -ml-4 hover:bg-slate-50 rounded-xl font-bold text-slate-400">
            <ArrowLeft className="w-4 h-4 mr-2" /> Retour
          </Button>
          <h1 className="text-4xl font-black uppercase tracking-tighter flex items-center gap-4">
            Nouvelle Entité <Building className="text-slate-300 w-10 h-10" />
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-2 space-y-8">
          <section className="space-y-6">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Layers className="w-4 h-4" /> Détails de l'organisation
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field label="Nom de l'entreprise" icon={<Building />} value={form.companyName} onChange={(v: string) => update('companyName', v)} placeholder="Ex: Africa Tech" required />
              <Field label="Type" value={form.companyType} onChange={(v: string) => update('companyType', v)} />
              <Field label="Pays" icon={<Globe />} value={form.country} onChange={(v: string) => update('country', v)} />
              <Field label="Ville" icon={<MapPin />} value={form.city} onChange={(v: string) => update('city', v)} placeholder="Lomé" required />
              <Field label="Téléphone Principal" icon={<Phone />} value={form.phonePrimary} onChange={(v: string) => update('phonePrimary', v)} required />
              <Field label="Téléphone Secondaire" value={form.phoneSecondary} onChange={(v: string) => update('phoneSecondary', v)} />
            </div>
          </section>

          <section className="space-y-6 pt-4">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <User className="w-4 h-4" /> Administrateur Racine
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field label="Nom complet" icon={<User />} value={form.adminName} onChange={(v: string) => update('adminName', v)} required />
              <Field label="Email Professionnel" icon={<Mail />} value={form.adminEmail} onChange={(v: string) => update('adminEmail', v)} type="email" required />
              <Field label="Mot de passe" icon={<Lock />} value={form.adminPassword} onChange={(v: string) => update('adminPassword', v)} type="password" required />
              <Field label="Confirmation" icon={<Lock />} value={form.adminPasswordConfirm} onChange={(v: string) => update('adminPasswordConfirm', v)} type="password" required />
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <Card className="p-8 border-none bg-slate-50 rounded-[2.5rem] sticky top-8 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6">Plan de service</h3>
            <select 
              value={form.planId} 
              onChange={e => update('planId', e.target.value)}
              className="w-full h-14 px-4 bg-white border-none rounded-2xl font-bold text-sm outline-none shadow-sm mb-8"
            >
              {plans.map(p => (
                <option key={p.id} value={p.id}>{p.name.toUpperCase()}</option>
              ))}
            </select>

            <Button 
              type="submit" 
              disabled={loading || plansLoading}
              className="w-full h-16 bg-slate-900 hover:bg-black text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] transition-all group"
            >
              {loading ? <Loader2 className="animate-spin" /> : <>Finaliser la création</>}
            </Button>
          </Card>
        </div>
      </form>
    </div>
  );
}

interface FieldProps {
  label: string;
  icon?: ReactNode;
  value: string | undefined;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}

function Field({ label, icon, value, onChange, type = "text", placeholder, required = false }: FieldProps) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">{label} {required && '*'}</label>
      <div className="relative">
        {icon && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">{icon}</div>}
        <Input 
          type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} required={required}
          className={`h-14 bg-slate-50 border-none rounded-2xl font-bold placeholder:text-slate-200 focus-visible:ring-1 focus-visible:ring-slate-200 ${icon ? 'pl-12' : 'pl-6'}`}
        />
      </div>
    </div>
  );
}