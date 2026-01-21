// src/pages/SubscriptionsPage.tsx
import React, { useEffect, useState } from "react";
import { subscriptionsService } from "../services/subscriptions.service";
import { Company } from "../services/companies.service";

const SubscriptionsPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const data = await subscriptionsService.getCompanies();
      setCompanies(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renew = async (companyId: string, durationDays: number) => {
    try {
      const updated = await subscriptionsService.renewSubscription(companyId, durationDays);
      setCompanies((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      alert("Abonnement renouvelé !");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const block = async (companyId: string) => {
    try {
      const updated = await subscriptionsService.blockSubscription(companyId);
      setCompanies((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      alert("Abonnement bloqué !");
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return <p>Chargement...</p>;
  if (error) return <p>Erreur: {error}</p>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Gestion des abonnements des entreprises</h1>
      <table className="w-full border border-gray-300">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">Nom</th>
            <th className="p-2 border">Plan</th>
            <th className="p-2 border">Début</th>
            <th className="p-2 border">Fin</th>
            <th className="p-2 border">Actif</th>
            <th className="p-2 border">Actions</th>
          </tr>
        </thead>
        <tbody>
          {companies.map((company) => (
            <tr key={company.id} className="text-center">
              <td className="p-2 border">{company.name}</td>
              <td className="p-2 border">{company.plan.name}</td>
              <td className="p-2 border">{new Date(company.subscriptionStart).toLocaleDateString()}</td>
              <td className="p-2 border">
                {company.subscriptionEnd
                  ? new Date(company.subscriptionEnd).toLocaleDateString()
                  : "Illimité"}
              </td>
              <td className="p-2 border">{company.isActive ? "Oui" : "Non"}</td>
              <td className="p-2 border space-x-2">
                <button
                  className="bg-green-500 text-white px-2 py-1 rounded"
                  onClick={() => renew(company.id, company.plan.durationDays)}
                >
                  Renouveler
                </button>
                <button
                  className="bg-red-500 text-white px-2 py-1 rounded"
                  onClick={() => block(company.id)}
                >
                  Bloquer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SubscriptionsPage;
