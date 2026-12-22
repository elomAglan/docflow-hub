import React, { useState, useEffect } from "react";
import { getErrorMessage } from "@/lib/api";
import { Plan } from "../types/plan";
import { plansService } from "@/services/plan.service"; // Vérifie le pluriel ici
import { 
  Save, Edit2, Trash2, Plus, HardDrive, Users, 
  Clock, X, RefreshCw, Building2 
} from "lucide-react";
import toast from "react-hot-toast";

const PlansManagement: React.FC = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [tempPlan, setTempPlan] = useState<Partial<Plan> | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const fetchPlans = async () => {
    try {
      const data = await plansService.getPlans();
      setPlans(data);
    } catch (error) {
      toast.error("Erreur lors de la récupération des plans");
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const startEdit = (plan: Plan) => {
    setEditingId(plan.id);
    // 💡 PLUS BESOIN de diviser par 1024^3, le backend envoie déjà des Go
    setTempPlan({ ...plan });
  };

  const startCreate = () => {
    setIsCreating(true);
    setTempPlan({
      name: "",
      monthlyPrice: 0,
      storageLimit: 1, 
      maxUsers: 1,
      maxDepartments: 5,
      durationDays: 30,
      currency: "EUR"
    });
  };

  const handleSave = async () => {
    if (!tempPlan || !tempPlan.name) return toast.error("Le nom est requis");
    
    setLoading(true);
    try {
      if (isCreating) {
        await plansService.createPlan(tempPlan);
        toast.success("Nouveau plan créé !");
      } else if (editingId) {
        await plansService.updatePlan(editingId, tempPlan);
        toast.success("Plan mis à jour !");
      }
      cancel();
      fetchPlans();
    } catch (error) {
      toast.error(getErrorMessage(error, "Une erreur est survenue"));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Supprimer ce plan ?")) return;
    try {
      await plansService.deletePlan(id);
      toast.success("Plan supprimé");
      fetchPlans();
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    }
  };

  const cancel = () => {
    setEditingId(null);
    setIsCreating(false);
    setTempPlan(null);
  };

  if (initialLoading) {
    return (
      <div className="flex h-full items-center justify-center p-20">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Gestion des Plans</h1>
        <p className="text-slate-500 text-sm">Configurez les offres et tarifs du système.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...plans, ...(isCreating ? [tempPlan as Plan] : [])].map((plan, index) => {
          const isCurrentlyEditing = editingId === plan.id || (isCreating && index === plans.length);
          
          return (
            <div 
              key={plan.id || 'new-plan'} 
              className={`relative bg-white rounded-2xl border-2 transition-all p-6 shadow-sm
                ${isCurrentlyEditing ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-xl' : 'border-gray-100'}`}
            >
              {/* Header: Nom et Boutons */}
              <div className="flex justify-between items-start mb-6">
                <div className="flex-1 mr-4">
                  {isCurrentlyEditing ? (
                    <input 
                      autoFocus
                      placeholder="Nom du plan"
                      className="text-xl font-bold border-b-2 border-indigo-300 outline-none w-full bg-indigo-50/50 px-2 py-1 rounded"
                      value={tempPlan?.name}
                      onChange={e => setTempPlan(prev => ({ ...prev!, name: e.target.value }))}
                    />
                  ) : (
                    <h3 className="text-xl font-bold capitalize text-slate-800">{plan.name}</h3>
                  )}
                </div>
                <div className="flex gap-1">
                  {isCurrentlyEditing ? (
                    <>
                      <button onClick={handleSave} disabled={loading} className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100">
                        <Save className="w-5 h-5" />
                      </button>
                      <button onClick={cancel} className="p-2 bg-gray-50 text-gray-400 rounded-lg hover:bg-gray-100">
                        <X className="w-5 h-5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => startEdit(plan)} className="p-2 text-slate-400 hover:text-indigo-600 rounded-lg">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(plan.id)} className="p-2 text-slate-400 hover:text-red-600 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Prix */}
              <div className="space-y-5">
                <div className="flex items-baseline">
                  {isCurrentlyEditing ? (
                    <div className="flex items-center bg-slate-50 rounded-lg px-3 py-2 w-full">
                      <input 
                        type="number"
                        className="text-3xl font-bold w-full bg-transparent outline-none"
                        value={tempPlan?.monthlyPrice}
                        onChange={e => setTempPlan(prev => ({ ...prev!, monthlyPrice: parseFloat(e.target.value) }))}
                      />
                      <span className="ml-1 font-bold text-slate-400 text-xl">{plan.currency || '€'}</span>
                    </div>
                  ) : (
                    <div className="flex items-baseline">
                      <span className="text-4xl font-black text-slate-900">{plan.monthlyPrice}</span>
                      <span className="text-slate-400 font-medium ml-2 text-lg">{plan.currency || '€'} / mois</span>
                    </div>
                  )}
                </div>

                {/* Détails Techniques */}
                <div className="pt-4 border-t border-gray-100 space-y-4">
                  {/* Stockage (Go) */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-slate-600">
                      <HardDrive className="w-5 h-5 mr-3 text-indigo-500" />
                      <span className="text-sm font-medium">Stockage (Go)</span>
                    </div>
                    {isCurrentlyEditing ? (
                      <input 
                        type="number" 
                        className="w-16 border-b-2 border-slate-200 outline-none text-right font-bold text-indigo-600"
                        value={tempPlan?.storageLimit} 
                        onChange={e => setTempPlan(prev => ({ ...prev!, storageLimit: parseFloat(e.target.value) }))}
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-800">
                        {plan.storageLimit} Go {/* 💡 Affichage direct */}
                      </span>
                    )}
                  </div>

                  {/* Utilisateurs */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-slate-600">
                      <Users className="w-5 h-5 mr-3 text-emerald-500" />
                      <span className="text-sm font-medium">Utilisateurs</span>
                    </div>
                    {isCurrentlyEditing ? (
                      <input 
                        type="number" 
                        className="w-16 border-b-2 border-slate-200 outline-none text-right font-bold text-emerald-600"
                        value={tempPlan?.maxUsers} 
                        onChange={e => setTempPlan(prev => ({ ...prev!, maxUsers: parseInt(e.target.value) }))}
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-800">{plan.maxUsers}</span>
                    )}
                  </div>

                  {/* Départements */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-slate-600">
                      <Building2 className="w-5 h-5 mr-3 text-amber-500" />
                      <span className="text-sm font-medium">Départements</span>
                    </div>
                    {isCurrentlyEditing ? (
                      <input 
                        type="number" 
                        className="w-16 border-b-2 border-slate-200 outline-none text-right font-bold text-amber-600"
                        value={tempPlan?.maxDepartments} 
                        onChange={e => setTempPlan(prev => ({ ...prev!, maxDepartments: parseInt(e.target.value) }))}
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-800">{plan.maxDepartments}</span>
                    )}
                  </div>

                  {/* Durée */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-slate-600">
                      <Clock className="w-5 h-5 mr-3 text-slate-400" />
                      <span className="text-sm font-medium">Validité</span>
                    </div>
                    {isCurrentlyEditing ? (
                      <input 
                        type="number" 
                        className="w-16 border-b-2 border-slate-200 outline-none text-right font-bold"
                        value={tempPlan?.durationDays} 
                        onChange={e => setTempPlan(prev => ({ ...prev!, durationDays: parseInt(e.target.value) }))}
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-800">
                        {plan.durationDays === 0 ? "Illimité" : `${plan.durationDays} j`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        
        {!isCreating && (
          <button 
            onClick={startCreate}
            className="border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-12 text-slate-400 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all group"
          >
            <Plus className="w-8 h-8 mb-4 group-hover:scale-110 transition-transform" />
            <span className="font-bold text-lg">Ajouter un plan</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default PlansManagement;