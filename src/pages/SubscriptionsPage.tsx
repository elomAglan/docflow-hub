import React, { useEffect, useState, useRef } from "react";
import { subscriptionsService } from "../services/subscriptions.service";
import { Company } from "../types/company";
import { Plan } from "../types/plan";
import toast, { Toaster } from "react-hot-toast";
import { 
  MoreVertical, RefreshCw, ArrowUpCircle, ArrowDownCircle, 
  Lock, Unlock, Search, Calendar, ShieldCheck, ShieldAlert 
} from "lucide-react";

// --- Sous-composant pour le Menu d'actions ---
const ActionMenu: React.FC<{
  company: Company;
  onRenew: () => void;
  onUpgrade: () => void;
  onDowngrade: () => void;
  onToggle: () => void;
}> = ({ company, onRenew, onUpgrade, onDowngrade, onToggle }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const actionClasses = "flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors";

  return (
    <div ref={menuRef} className="relative inline-block text-left">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
      >
        <MoreVertical className="w-5 h-5 text-gray-500" />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none border border-gray-100">
          <div className="py-1">
            <button onClick={() => { onRenew(); setIsOpen(false); }} className={actionClasses}>
              <RefreshCw className="w-4 h-4 mr-2 text-blue-500" /> Renouveler
            </button>
            <button onClick={() => { onUpgrade(); setIsOpen(false); }} className={actionClasses}>
              <ArrowUpCircle className="w-4 h-4 mr-2 text-green-500" /> Upgrade
            </button>
            <button onClick={() => { onDowngrade(); setIsOpen(false); }} className={actionClasses}>
              <ArrowDownCircle className="w-4 h-4 mr-2 text-orange-500" /> Downgrade
            </button>
            <div className="border-t border-gray-100 my-1"></div>
            <button onClick={() => { onToggle(); setIsOpen(false); }} className={`${actionClasses} ${company.isActive ? 'text-red-600' : 'text-green-600'}`}>
              {company.isActive ? (
                <><Lock className="w-4 h-4 mr-2" /> Bloquer</>
              ) : (
                <><Unlock className="w-4 h-4 mr-2" /> Activer</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Composant Modal ---
const Modal: React.FC<any> = ({ isOpen, onClose, onConfirm, title, message, loading }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 text-slate-900">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-6 transform transition-all">
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button 
            disabled={loading} 
            onClick={onClose}
            className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg font-medium transition-colors"
          >
            Annuler
          </button>
          <button 
            disabled={loading} 
            onClick={onConfirm}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors shadow-sm disabled:opacity-50"
          >
            {loading ? "Traitement..." : "Confirmer"}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Page Principale ---
const SubscriptionsPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalConfig, setModalConfig] = useState<any>({ isOpen: false, title: "", message: "", onConfirm: () => {} });

  useEffect(() => {
    Promise.all([fetchCompanies(), fetchPlans()]).finally(() => setLoading(false));
  }, []);

  const fetchCompanies = async () => {
    try {
      const data = await subscriptionsService.getCompanies();
      setCompanies(data);
    } catch { toast.error("Erreur lors du chargement des entreprises"); }
  };

  const fetchPlans = async () => {
    try {
      const data = await subscriptionsService.getPlans();
      setPlans(data);
    } catch { }
  };

  // Les fonctions handleRenew, handleToggle, handlePlanChange restent identiques au niveau logique...
  // (Je les omets ici pour la brièveté du code UI, mais garde les tiennes)
  
  const handleRenew = (id: string) => {
    setModalConfig({
      isOpen: true,
      title: "Renouvellement",
      message: "Voulez-vous vraiment renouveler l'abonnement pour une nouvelle période ?",
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          const updated = await subscriptionsService.renewSubscription(id);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Abonnement renouvelé avec succès");
          setModalConfig((prev: any) => ({ ...prev, isOpen: false }));
        } catch (e: any) { toast.error(e.message); } 
        finally { setIsSubmitting(false); }
      }
    });
  };

  const handleToggle = (company: Company) => {
    const isBlocking = company.isActive;
    setModalConfig({
      isOpen: true,
      title: isBlocking ? "Bloquer l'accès" : "Réactiver l'accès",
      message: `Êtes-vous sûr de vouloir changer le statut de ${company.name} ?`,
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          const updated = isBlocking 
            ? await subscriptionsService.blockSubscription(company.id) 
            : await subscriptionsService.reactivateSubscription(company.id);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Statut mis à jour");
          setModalConfig((prev: any) => ({ ...prev, isOpen: false }));
        } catch { toast.error("Erreur de mise à jour"); } 
        finally { setIsSubmitting(false); }
      }
    });
  };

  const handlePlanChange = (company: Company, type: 'upgrade' | 'downgrade') => {
    const sorted = [...plans].sort((a,b) => parseFloat(a.monthlyPrice as any) - parseFloat(b.monthlyPrice as any));
    const target = type === 'upgrade' 
      ? sorted.find(p => parseFloat(p.monthlyPrice as any) > parseFloat(company.plan.monthlyPrice as any))
      : sorted.reverse().find(p => parseFloat(p.monthlyPrice as any) < parseFloat(company.plan.monthlyPrice as any));

    if (!target) return toast.error("Aucun plan disponible dans cette direction");

    setModalConfig({
      isOpen: true,
      title: type === 'upgrade' ? "Upgrade Abonnement" : "Downgrade Abonnement",
      message: `Voulez-vous passer ${company.name} au plan ${target.name} ?`,
      onConfirm: async () => {
        setIsSubmitting(true);
        try {
          const updated = type === 'upgrade' 
            ? await subscriptionsService.upgradeSubscription(company.id, target, parseFloat(target.monthlyPrice as any))
            : await subscriptionsService.requestDowngrade(company.id, target);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Modification du plan effectuée");
          setModalConfig((prev: any) => ({ ...prev, isOpen: false }));
        } catch (e: any) { toast.error(e.message); } 
        finally { setIsSubmitting(false); }
      }
    });
  };

  const filtered = companies.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <Toaster position="top-right" />
      
      <Modal 
        {...modalConfig} 
        loading={isSubmitting} 
        onClose={() => setModalConfig((prev: any) => ({ ...prev, isOpen: false }))} 
      />

      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">Gestion des Abonnements</h1>
            <p className="text-slate-500 mt-1">Supervisez et gérez les licences de vos clients.</p>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text"
              placeholder="Rechercher un client..."
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl w-full md:w-80 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        <main className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-20 space-y-4">
               <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
               <p className="text-slate-500 animate-pulse">Chargement des données...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-slate-600">
                    <th className="px-6 py-4 font-semibold text-sm">Client</th>
                    <th className="px-6 py-4 font-semibold text-sm">Plan Actuel</th>
                    <th className="px-6 py-4 font-semibold text-sm text-center">Expiration</th>
                    <th className="px-6 py-4 font-semibold text-sm text-center">Statut</th>
                    <th className="px-6 py-4 font-semibold text-sm text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.length > 0 ? filtered.map(company => (
                    <tr key={company.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-800">{company.name}</div>
                        <div className="text-xs text-slate-400 font-mono tracking-tighter">{company.id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex flex-col">
                          <span className="font-medium text-indigo-700">{company.plan.name}</span>
                          {company.pendingDowngrade && (
                            <span className="text-[10px] text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded mt-1 border border-orange-100 uppercase tracking-wider">
                              Downgrade en attente
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center text-sm text-slate-600">
                          <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                          {company.subscriptionEnd ? new Date(company.subscriptionEnd).toLocaleDateString() : "Indéfini"}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                          ${company.isActive 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'}`}>
                          {company.isActive ? (
                            <><ShieldCheck className="w-3 h-3 mr-1" /> Actif</>
                          ) : (
                            <><ShieldAlert className="w-3 h-3 mr-1" /> Bloqué</>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <ActionMenu 
                          company={company}
                          onRenew={() => handleRenew(company.id)}
                          onUpgrade={() => handlePlanChange(company, 'upgrade')}
                          onDowngrade={() => handlePlanChange(company, 'downgrade')}
                          onToggle={() => handleToggle(company)}
                        />
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                        Aucune entreprise trouvée pour "{searchTerm}"
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SubscriptionsPage;