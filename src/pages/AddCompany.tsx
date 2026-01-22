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
  const [companyType, setCompanyType] = useState('Entreprise'); // champ obligatoire
  const [country, setCountry] = useState(''); // champ obligatoire
  const [city, setCity] = useState(''); // champ obligatoire
  const [phonePrimary, setPhonePrimary] = useState(''); // champ obligatoire
  const [phoneSecondary, setPhoneSecondary] = useState(''); // optionnel
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [plan, setPlan] = useState('basic');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validation mot de passe
    if (adminPassword !== adminPasswordConfirm) {
      alert('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);

    try {
      const payload: CreateCompanyData = {
        companyName: companyName.trim(),
        companyType: companyType.trim(),
        country: country.trim(),
        city: city.trim(),
        phonePrimary: phonePrimary.trim(),
        phoneSecondary: phoneSecondary.trim() || undefined,
        plan,
        adminName: adminName.trim(),
        adminEmail: adminEmail.toLowerCase().trim(),
        adminPassword,
      };

      await companiesService.createCompany(payload);

      alert('✅ Entreprise et administrateur créés avec succès !');

      // Reset du formulaire
      setCompanyName('');
      setCompanyType('Entreprise');
      setCountry('');
      setCity('');
      setPhonePrimary('');
      setPhoneSecondary('');
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setAdminPasswordConfirm('');
      setPlan('basic');

    } catch (error: any) {
      console.error(error);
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
            {/* Nom de l'entreprise */}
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

            {/* Type d'entreprise */}
            <div className="space-y-2">
              <label className="text-sm font-semibold">Type d'entreprise *</label>
              <Input
                value={companyType}
                onChange={(e) => setCompanyType(e.target.value)}
                placeholder="Ex: SARL, SA, Startup"
                required
              />
            </div>

            {/* Pays */}
            <div className="space-y-2">
              <label className="text-sm font-semibold">Pays *</label>
              <Input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Ex: Côte d'Ivoire"
                required
              />
            </div>

            {/* Ville */}
            <div className="space-y-2">
              <label className="text-sm font-semibold">Ville *</label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex: Abidjan"
                required
              />
            </div>

            {/* Téléphone principal */}
            <div className="space-y-2">
              <label className="text-sm font-semibold">Téléphone principal *</label>
              <Input
                value={phonePrimary}
                onChange={(e) => setPhonePrimary(e.target.value)}
                placeholder="+225 07..."
                required
              />
            </div>

            {/* Téléphone secondaire */}
            <div className="space-y-2">
              <label className="text-sm font-semibold">Téléphone secondaire</label>
              <Input
                value={phoneSecondary}
                onChange={(e) => setPhoneSecondary(e.target.value)}
                placeholder="+225 01..."
              />
            </div>

            {/* Plan */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold">Plan d'abonnement</label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="basic">Plan Basic (Essai gratuit)</option>
                <option value="pro">Plan Professionnel</option>
                <option value="enterprise">Plan Entreprise</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Admin */}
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
              <Input
                className="pl-9"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Jean Dupont"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Email professionnel *</label>
              <Input
                className="pl-9"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@entreprise.com"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Mot de passe *</label>
              <Input
                className="pl-9"
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="********"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Confirmation *</label>
              <Input
                className="pl-9"
                type="password"
                value={adminPasswordConfirm}
                onChange={(e) => setAdminPasswordConfirm(e.target.value)}
                placeholder="********"
                required
              />
            </div>
          </CardContent>
          <CardContent className="flex justify-end bg-muted/30 py-4">
            <Button 
              type="submit" 
              className="gap-2 min-w-[200px]" 
              disabled={loading}
            >
              {loading ? "Traitement..." : (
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
