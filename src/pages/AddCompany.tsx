// src/pages/AddCompany.tsx
import { useState } from 'react';
import { companiesService } from '@/services/companies.service';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, User, Building, Lock, Phone } from 'lucide-react'; // ajout Phone

export default function AddCompany() {
  const [companyName, setCompanyName] = useState('');
  const [companyPhone, setCompanyPhone] = useState(''); // nouvel état pour le numéro
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [plan, setPlan] = useState('basic');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!companyName || !adminName || !adminEmail || !adminPassword || !adminPasswordConfirm) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (adminPassword !== adminPasswordConfirm) {
      alert('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        companyName,
        plan,
        adminName,
        adminEmail,
        adminPassword,
        phone: companyPhone || undefined, // ajout du numéro
      };

      await companiesService.createCompany(payload);

      alert('Entreprise et admin créés avec succès !');

      // reset des champs
      setCompanyName('');
      setCompanyPhone('');
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setAdminPasswordConfirm('');
      setPlan('basic');
    } catch (error: any) {
      console.log(error);
      alert(error.message || "Erreur lors de la création.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Ajouter une entreprise"
        description="Créez un nouveau compte entreprise et un administrateur associé"
      />

      <Card className="shadow-card">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Informations sur l'entreprise</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Nom de l'entreprise */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Nom de l'entreprise *
              </label>
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex: Acme Corp"
                  required
                />
              </div>
            </div>

            {/* Numéro de téléphone */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Numéro de téléphone
              </label>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <Input
                  type="tel"
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  placeholder="Ex: +228 90 00 00 00"
                />
              </div>
            </div>

            {/* Plan */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Plan d'abonnement
              </label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg"
              >
                <option value="basic">Basique</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Entreprise</option>
              </select>
            </div>
          </CardContent>

          <CardHeader>
            <CardTitle>Compte administrateur</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Nom de l'admin */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Nom de l'admin *
              </label>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Ex: Elom Agbéko"
                  required
                />
              </div>
            </div>

            {/* Email de l'admin */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Email de l'admin *
              </label>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@entreprise.com"
                  required
                />
              </div>
            </div>

            {/* Mot de passe */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Mot de passe *
              </label>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-muted-foreground" />
                <Input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="********"
                  required
                />
              </div>
            </div>

            {/* Confirmer mot de passe */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Confirmer le mot de passe *
              </label>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-muted-foreground" />
                <Input
                  type="password"
                  value={adminPasswordConfirm}
                  onChange={(e) => setAdminPasswordConfirm(e.target.value)}
                  placeholder="********"
                  required
                />
              </div>
            </div>
          </CardContent>

          <CardContent className="flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? 'Création en cours...' : 'Créer l’entreprise et l’admin'}
            </Button>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
