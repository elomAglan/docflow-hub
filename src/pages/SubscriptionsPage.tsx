import React, { useEffect, useState, useRef } from "react";
import { subscriptionsService } from "../services/subscriptions.service";
import { Company } from "../types/company";
import { Plan } from "../types/plan";
import { 
  RefreshCw, Ban, CheckCircle, AlertCircle, 
  Search, Calendar, Building2, ShieldCheck, Loader2, 
  ArrowUp, ArrowDown, MoreVertical, FileText 
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

// --- Sous-composant pour le Menu d'actions (3 points) ---
const ActionMenu: React.FC<{
  company: Company;
  onRenew: () => void;
  onUpgrade: () => void;
  onDowngrade: () => void;
  onToggle: () => void;
}> = ({ company, onRenew, onUpgrade, onDowngrade, onToggle }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fermer le menu au clic extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
      >
        <MoreVertical className="w-5 h-5 text-gray-500" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 z-30 py-2 animate-in fade-in zoom-in duration-100">
          <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Abonnement</div>
          <button onClick={() => { onRenew(); setIsOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
            <RefreshCw className="w-4 h-4" /> Renouveler
          </button>
          <button onClick={() => { onUpgrade(); setIsOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors">
            <ArrowUp className="w-4 h-4" /> Mettre à niveau (Upgrade)
          </button>
          <button onClick={() => { onDowngrade(); setIsOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600 transition-colors">
            <ArrowDown className="w-4 h-4" /> Rétrograder (Downgrade)
          </button>
          
          <div className="h-px bg-gray-100 my-1" />
          <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sécurité</div>
          <button onClick={() => { onToggle(); setIsOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${company.isActive ? "text-red-600 hover:bg-red-50" : "text-emerald-600 hover:bg-emerald-50"}`}>
            {company.isActive ? <><Ban className="w-4 h-4" /> Bloquer l'accès</> : <><CheckCircle className="w-4 h-4" /> Réactiver l'accès</>}
          </button>
        </div>
      )}
    </div>
  );
};

// --- Composant Modal (Identique avec légères corrections UI) ---
const Modal: React.FC<any> = ({ isOpen, onClose, onConfirm, title, message, type, loading }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-white">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${type === 'danger' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
          {type === 'danger' ? <AlertCircle className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-500 leading-relaxed mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button disabled={loading} onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-all">Annuler</button>
          <button disabled={loading} onClick={onConfirm} className={`px-5 py-2.5 text-sm font-semibold text-white rounded-xl flex items-center gap-2 transition-all shadow-lg ${type === 'danger' ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'}`}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmer"}
          </button>
        </div>
      </div>
    </div>
  );
};

const SubscriptionsPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalConfig, setModalConfig] = useState<any>({ isOpen: false });

  useEffect(() => {
    Promise.all([fetchCompanies(), fetchPlans()]).finally(() => setLoading(false));
  }, []);

  const fetchCompanies = async () => {
    try {
      const data = await subscriptionsService.getCompanies();
      setCompanies(data);
    } catch { toast.error("Erreur de chargement"); }
  };

  const fetchPlans = async () => {
    try {
      const data = await subscriptionsService.getPlans();
      setPlans(data);
    } catch { }
  };

  // --- Handlers (Logique métier identique à votre code) ---
  const handleRenew = (id: string) => {
    setModalConfig({
      isOpen: true, type: 'info', title: "Renouvellement",
      message: "Voulez-vous prolonger l'abonnement de ce client ?",
      action: async () => {
        setIsSubmitting(true);
        try {
          const updated = await subscriptionsService.renewSubscription(id);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Abonnement renouvelé");
          setModalConfig({ isOpen: false });
        } catch (e: any) { toast.error(e.message); } finally { setIsSubmitting(false); }
      }
    });
  };

  const handleToggle = (company: Company) => {
    const isBlocking = company.isActive;
    setModalConfig({
      isOpen: true, type: isBlocking ? 'danger' : 'info',
      title: isBlocking ? "Bloquer l'accès" : "Réactiver l'accès",
      message: `Action irréversible sur l'accès de ${company.name}. Continuer ?`,
      action: async () => {
        setIsSubmitting(true);
        try {
          const updated = isBlocking ? await subscriptionsService.blockSubscription(company.id) : await subscriptionsService.reactivateSubscription(company.id);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Statut mis à jour");
          setModalConfig({ isOpen: false });
        } catch { toast.error("Erreur système"); } finally { setIsSubmitting(false); }
      }
    });
  };

  const handlePlanChange = (company: Company, type: 'upgrade' | 'downgrade') => {
    // ... (Votre logique de recherche de plan identique)
    // Raccourci pour l'exemple :
    const sorted = [...plans].sort((a,b) => parseFloat(a.monthlyPrice as any) - parseFloat(b.monthlyPrice as any));
    const target = type === 'upgrade' 
      ? sorted.find(p => parseFloat(p.monthlyPrice as any) > parseFloat(company.plan.monthlyPrice as any))
      : sorted.reverse().find(p => parseFloat(p.monthlyPrice as any) < parseFloat(company.plan.monthlyPrice as any));

    if (!target) return toast.error("Aucun plan correspondant trouvé");

    setModalConfig({
      isOpen: true, type: 'info', title: `Changement de plan`,
      message: `Passer de ${company.plan.name} vers ${target.name} ?`,
      action: async () => {
        setIsSubmitting(true);
        try {
          const updated = type === 'upgrade' 
            ? await subscriptionsService.upgradeSubscription(company.id, target, parseFloat(target.monthlyPrice as any))
            : await subscriptionsService.requestDowngrade(company.id, target);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Plan modifié avec succès");
          setModalConfig({ isOpen: false });
        } catch (e: any) { toast.error(e.message); } finally { setIsSubmitting(false); }
      }
    });
  };

  const filtered = companies.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-8 font-sans">
      <Toaster position="bottom-center" />
      <Modal {...modalConfig} loading={isSubmitting} onClose={() => setModalConfig({ ...modalConfig, isOpen: false })} />

      <header className="max-w-7xl mx-auto mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-200">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Subscriptions</h1>
          </div>
          <p className="text-slate-500 font-medium">Gestion centrale des comptes et facturation Docflow.</p>
        </div>

        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
          <input 
            type="text"
            placeholder="Rechercher un client..."
            className="pl-12 pr-6 py-3.5 bg-white border border-slate-200 rounded-2xl w-full md:w-96 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400 shadow-sm transition-all font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="relative">
                <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
                <div className="absolute inset-0 blur-xl bg-blue-400/20 animate-pulse"></div>
            </div>
            <p className="text-slate-400 font-bold tracking-widest text-xs uppercase">Chargement des données</p>
          </div>
        ) : (
          <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Client</th>
                    <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Offre</th>
                    <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Validité</th>
                    <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Statut</th>
                    <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map(company => (
                    <tr key={company.id} className="hover:bg-slate-50/80 transition-all duration-200 group">
                      <td className="px-8 py-6">
                         <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-600 font-black text-sm shadow-inner">
                               {company.name.substring(0,2).toUpperCase()}
                            </div>
                            <div>
                                <div className="font-bold text-slate-800">{company.name}</div>
                                <div className="text-[10px] text-slate-400 font-medium">ID: {company.id.slice(0,8)}</div>
                            </div>
                         </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm">
                           <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                           <span className="text-xs font-black text-slate-700 uppercase tracking-tighter">{company.plan.name}</span>
                        </div>
                        {company.pendingDowngrade && (
                            <div className="flex items-center gap-1 mt-2 text-orange-500 font-bold text-[9px] uppercase tracking-wider">
                                <ArrowDown className="w-3 h-3" /> Changement prévu
                            </div>
                        )}
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-600 flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-blue-500" />
                            {company.subscriptionEnd ? new Date(company.subscriptionEnd).toLocaleDateString() : "Indéfini"}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold mt-1 uppercase tracking-tighter">Échéance finale</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black tracking-[0.1em] shadow-sm border ${
                            company.isActive 
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100" 
                            : "bg-rose-50 text-rose-600 border-rose-100"
                        }`}>
                           {company.isActive ? <CheckCircle className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                           {company.isActive ? "OPÉRATIONNEL" : "INTERROMPU"}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <ActionMenu 
                          company={company}
                          onRenew={() => handleRenew(company.id)}
                          onUpgrade={() => handlePlanChange(company, 'upgrade')}
                          onDowngrade={() => handlePlanChange(company, 'downgrade')}
                          onToggle={() => handleToggle(company)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="py-24 text-center">
                  <div className="inline-flex p-6 bg-slate-50 rounded-[2.5rem] mb-4">
                    <Building2 className="w-12 h-12 text-slate-200" />
                  </div>
                  <h3 className="text-slate-400 font-bold uppercase tracking-widest text-sm">Aucun résultat trouvé</h3>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SubscriptionsPage;