// src/pages/AddCompany.tsx
import { useState } from 'react';
import { companiesService, CreateCompanyData } from '@/services/companies.service';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, User, Building, Lock, Phone, CheckCircle2 } from 'lucide-react';

export default function AddCompany() {
  const [companyName, setCompanyName] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [plan, setPlan] = useState('basic');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validations locales
    if (adminPassword !== adminPasswordConfirm) {
      alert('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);

    try {
      const payload: CreateCompanyData = {
        companyName: companyName.trim(),
        plan,
        adminName: adminName.trim(),
        adminEmail: adminEmail.toLowerCase().trim(),
        adminPassword,
        phone: companyPhone.trim() || undefined,
      };

      await companiesService.createCompany(payload);

      alert('✅ Entreprise et administrateur créés avec succès !');

      // 2. Reset du formulaire
      setCompanyName('');
      setCompanyPhone('');
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setAdminPasswordConfirm('');
      setPlan('basic');
      
    } catch (error: any) {
      console.error(error);
      // Le service renvoie déjà un message d'erreur clair du backend
      alert(error.message || "Une erreur est survenue lors de la création.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Ajouter une entreprise"
        description="Configurez une nouvelle organisation et son compte administrateur racine."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="shadow-md border-t-4 border-t-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="w-5 h-5 text-primary" />
              Informations sur l'organisation
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Nom de l'entreprise *</label>
              <div className="relative">
                <Building className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex: Ivoire Tech"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Téléphone professionnel</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  type="tel"
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  placeholder="+225 07..."
                />
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold">Plan d'abonnement</label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="basic">Plan Basic (Essai gratuit)</option>
                <option value="pro">Plan Professionnel</option>
                <option value="enterprise">Plan Entreprise</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Compte Administrateur Principal
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Nom complet *</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Jean Dupont"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Email professionnel *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@entreprise.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Mot de passe *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="********"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Confirmation *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  type="password"
                  value={adminPasswordConfirm}
                  onChange={(e) => setAdminPasswordConfirm(e.target.value)}
                  placeholder="********"
                  required
                />
              </div>
            </div>
          </CardContent>
          <CardContent className="flex justify-end bg-muted/30 py-4">
            <Button 
              type="submit" 
              className="gap-2 min-w-[200px]" 
              disabled={loading}
            >
              {loading ? (
                "Traitement..."
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Finaliser la création
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}