import React, { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api";
import { subscriptionsService } from "../services/subscriptions.service";
import { Company } from "../types/company";
import { Plan } from "../types/plan";
import toast, { Toaster } from "react-hot-toast";
import { 
  RefreshCw, ArrowUpCircle, ArrowDownCircle, 
  Lock, Unlock, Search, X, Settings2, Building2
} from "lucide-react";

// --- Composant Modal de Confirmation ---
interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  loading?: boolean;
}

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, loading }: ConfirmModalProps) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-slate-900">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 transform animate-in fade-in zoom-in duration-200">
        <h3 className="text-2xl font-black mb-2">{title}</h3>
        <p className="text-slate-500 mb-8">{message}</p>
        <div className="flex justify-end gap-3">
          <button disabled={loading} onClick={onClose} className="px-5 py-2.5 text-slate-500 hover:bg-slate-100 rounded-xl font-bold transition-colors">
            Annuler
          </button>
          <button disabled={loading} onClick={onConfirm} className="px-8 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl font-black transition-all shadow-lg active:scale-95 disabled:opacity-50">
            {loading ? "Chargement..." : "Confirmer"}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Modal d'Actions Principale (Remplace le Dropdown) ---
const ActionsPanel: React.FC<{
  company: Company | null;
  isOpen: boolean;
  onClose: () => void;
  actions: {
    onRenew: (id: string) => void;
    onToggle: (c: Company) => void;
    onPlan: (c: Company, type: 'upgrade' | 'downgrade') => void;
  }
}> = ({ company, isOpen, onClose, actions }) => {
  if (!isOpen || !company) return null;

  const btnClass = "flex items-center gap-4 w-full p-4 rounded-2xl border-2 border-slate-50 hover:border-slate-200 hover:bg-slate-50 transition-all group";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
        <div className="p-8 border-b border-slate-50 flex justify-between items-start">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Actions Entreprise</span>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{company.name}</h3>
            <code className="text-[10px] text-slate-400 font-mono mt-1 block">ID: {company.id}</code>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-8 grid gap-3">
          <button onClick={() => { actions.onRenew(company.id); onClose(); }} className={btnClass}>
            <div className="p-3 bg-blue-50 rounded-xl text-blue-600 group-hover:scale-110 transition-transform"><RefreshCw className="w-5 h-5" /></div>
            <div className="text-left"><p className="font-black text-sm uppercase">Renouveler</p><p className="text-xs text-slate-400">Étendre l'abonnement actuel</p></div>
          </button>

          <button onClick={() => { actions.onPlan(company, 'upgrade'); onClose(); }} className={btnClass}>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 group-hover:scale-110 transition-transform"><ArrowUpCircle className="w-5 h-5" /></div>
            <div className="text-left"><p className="font-black text-sm uppercase text-emerald-700">Upgrade</p><p className="text-xs text-slate-400">Passer au plan supérieur</p></div>
          </button>

          <button onClick={() => { actions.onPlan(company, 'downgrade'); onClose(); }} className={btnClass}>
            <div className="p-3 bg-orange-50 rounded-xl text-orange-600 group-hover:scale-110 transition-transform"><ArrowDownCircle className="w-5 h-5" /></div>
            <div className="text-left"><p className="font-black text-sm uppercase text-orange-700">Downgrade</p><p className="text-xs text-slate-400">Réduire les capacités du plan</p></div>
          </button>

          <button onClick={() => { actions.onToggle(company); onClose(); }} className={`${btnClass} ${company.isActive ? 'hover:bg-red-50 hover:border-red-100' : 'hover:bg-emerald-50 hover:border-emerald-100'}`}>
            <div className={`p-3 rounded-xl ${company.isActive ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
              {company.isActive ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
            </div>
            <div className="text-left">
              <p className={`font-black text-sm uppercase ${company.isActive ? 'text-red-600' : 'text-emerald-600'}`}>
                {company.isActive ? "Bloquer l'accès" : "Réactiver"}
              </p>
              <p className="text-xs text-slate-400">{company.isActive ? "Suspendre les services" : "Rétablir les accès"}</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Page Principale ---
const SubscriptionsPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  
  // États pour les Modals
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void }>({ isOpen: false, title: "", message: "", onConfirm: () => {} });

  useEffect(() => {
    const init = async () => {
      try {
        const [data, plansData] = await Promise.all([
          subscriptionsService.getCompanies(),
          subscriptionsService.getPlans()
        ]);
        setCompanies(data);
        setPlans(plansData);
      } catch { toast.error("Erreur serveur"); } 
      finally { setLoading(false); }
    };
    init();
  }, []);

  const handleRenew = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: "Confirmer le renouvellement",
      message: "Cette action va prolonger la période d'abonnement du client.",
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          const updated = await subscriptionsService.renewSubscription(id);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Renouvelé !");
          setConfirmConfig((p) => ({ ...p, isOpen: false }));
        } catch (e) { toast.error(getErrorMessage(e)); } 
        finally { setIsSubmitting(false); }
      }
    });
  };

  const handleToggle = (company: Company) => {
    setConfirmConfig({
      isOpen: true,
      title: company.isActive ? "Bloquer l'entité" : "Réactiver l'entité",
      message: `Voulez-vous modifier l'accès pour ${company.name} ?`,
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          const updated = company.isActive 
            ? await subscriptionsService.blockSubscription(company.id) 
            : await subscriptionsService.reactivateSubscription(company.id);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Statut mis à jour");
          setConfirmConfig((p) => ({ ...p, isOpen: false }));
        } catch { toast.error("Erreur mise à jour"); } 
        finally { setIsSubmitting(false); }
      }
    });
  };

  const handlePlanChange = (company: Company, type: 'upgrade' | 'downgrade') => {
    setConfirmConfig({
      isOpen: true,
      title: type.toUpperCase(),
      message: `Appliquer un ${type} sur le compte de ${company.name} ?`,
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          let updated;
          if (type === 'upgrade') updated = await subscriptionsService.upgradeSubscription(company.id);
          else updated = await subscriptionsService.requestDowngrade(company.id, plans[0]);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Plan modifié");
          setConfirmConfig((p) => ({ ...p, isOpen: false }));
        } catch (e) { toast.error(getErrorMessage(e)); } 
        finally { setIsSubmitting(false); }
      }
    });
  };

 // Filtrage par Nom OU par ID (insensible à la casse)
const filtered = companies.filter(c => 
  c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
  c.id.toLowerCase().includes(searchTerm.toLowerCase())
);

  return (
    <div className="min-h-screen bg-white p-8 max-w-7xl mx-auto space-y-10 text-slate-900">
      <Toaster position="top-right" />
      
      {/* Modal de Confirmation Finale */}
      <ConfirmModal 
        {...confirmConfig} 
        loading={isSubmitting} 
        onClose={() => setConfirmConfig((p) => ({ ...p, isOpen: false }))} 
      />

      {/* Panel d'Actions (Modal au clic sur ligne) */}
      <ActionsPanel 
        isOpen={!!selectedCompany}
        company={selectedCompany}
        onClose={() => setSelectedCompany(null)}
        actions={{ onRenew: handleRenew, onToggle: handleToggle, onPlan: handlePlanChange }}
      />

      <header className="flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter flex items-center gap-3">
            Abonnements <Settings2 className="text-slate-200 w-10 h-10" />
          </h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">Gestion des licences et cycles de facturation</p>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
          <input 
            type="text"
            placeholder="Rechercher une entité..."
            className="pl-12 pr-6 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 ring-slate-100 outline-none w-80 shadow-inner"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <main className="bg-white rounded-[2.5rem] border-2 border-slate-50 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-32">
            <RefreshCw className="w-10 h-10 text-slate-200 animate-spin" />
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 bg-slate-50/30">
                <th className="px-8 py-6">Entité</th>
                <th className="px-8 py-6">Plan Actuel</th>
                <th className="px-8 py-6 text-center">Expiration</th>
                <th className="px-8 py-6 text-center">Statut</th>
                <th className="px-8 py-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(company => (
                <tr 
                  key={company.id} 
                  onClick={() => setSelectedCompany(company)}
                  className="group hover:bg-slate-50/80 transition-all cursor-pointer"
                >
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-lg shadow-slate-200">
                        <Building2 size={18} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-tight">{company.name}</span>
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-tight mt-0.5">ID: {company.id}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-xs font-black text-slate-500 uppercase bg-slate-100 px-3 py-1 rounded-lg">{company.plan.name}</span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className="text-xs font-bold text-slate-600">
                      {company.subscriptionEnd ? new Date(company.subscriptionEnd).toLocaleDateString() : "—"}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${company.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${company.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                      {company.isActive ? "Actif" : "Bloqué"}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button className="p-2 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-all">
                      <Settings2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
};

export default SubscriptionsPage;