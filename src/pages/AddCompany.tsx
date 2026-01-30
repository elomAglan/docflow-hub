import { useState, useEffect } from 'react';
import { companiesService, CreateCompanyData } from '@/services/companies.service';
import { plansService } from '@/services/plan.service'; // Import de ton service corrigé
import { Plan } from '@/types/plan'; // Import de ton type Plan
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, User, Building, Lock, Phone, CheckCircle2, Globe, MapPin, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function AddCompany() {
  const { toast } = useToast();

  // États du formulaire
  const [companyName, setCompanyName] = useState('');
  const [companyType, setCompanyType] = useState('SARL');
  const [country, setCountry] = useState('Togo');
  const [city, setCity] = useState('');
  const [phonePrimary, setPhonePrimary] = useState('');
  const [phoneSecondary, setPhoneSecondary] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  
  // États pour les plans dynamiques
  const [plans, setPlans] = useState<Plan[]>([]);
  const [planId, setPlanId] = useState(''); 
  const [plansLoading, setPlansLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  // 🔹 Charger les plans au montage du composant
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const data = await plansService.getPlans();
        setPlans(data);
        if (data.length > 0) {
          setPlanId(data[0].id); // Sélectionne le premier plan par défaut
        }
      } catch (error: any) {
        console.error("Erreur chargement plans:", error);
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de charger les plans d'abonnement.",
        });
      } finally {
        setPlansLoading(false);
      }
    };
    fetchPlans();
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (adminPassword !== adminPasswordConfirm) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Les mots de passe ne correspondent pas.",
      });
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
        planId, // Utilise l'ID réel de la DB
        adminName: adminName.trim(),
        adminEmail: adminEmail.toLowerCase().trim(),
        adminPassword,
      };

      await companiesService.createCompany(payload);

      toast({
        title: "Succès",
        description: "Entreprise et administrateur créés avec succès !",
      });

      // Reset
      setCompanyName('');
      setCity('');
      setPhonePrimary('');
      setPhoneSecondary('');
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setAdminPasswordConfirm('');
      if (plans.length > 0) setPlanId(plans[0].id);

    } catch (error: any) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Erreur de création",
        description: error.response?.data?.message || "Une erreur est survenue.",
      });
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
        {/* Section Organisation */}
        <Card className="shadow-md border-t-4 border-t-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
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
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Type d'entreprise *</label>
              <Input
                value={companyType}
                onChange={(e) => setCompanyType(e.target.value)}
                placeholder="Ex: SARL, SA, Startup"
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-primary/80 flex items-center gap-1">
                <Globe className="w-3 h-3" /> Pays *
              </label>
              <Input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Ex: Togo"
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Ville *
              </label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex: Lomé"
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Téléphone principal *</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  value={phonePrimary}
                  onChange={(e) => setPhonePrimary(e.target.value)}
                  placeholder="+228 90..."
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Téléphone secondaire</label>
              <Input
                value={phoneSecondary}
                onChange={(e) => setPhoneSecondary(e.target.value)}
                placeholder="+228 22..."
                disabled={loading}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-primary">Plan d'abonnement *</label>
              {plansLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground italic">
                  <Loader2 className="w-4 h-4 animate-spin" /> Chargement des plans...
                </div>
              ) : (
                <select
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.monthlyPrice.toLocaleString()} XOF / mois
                    </option>
                  ))}
                </select>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section Admin */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="w-5 h-5 text-primary" />
              Compte Administrateur Principal
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Nom complet de l'admin *</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Koffi Mensah"
                  required
                  disabled={loading}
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
                  disabled={loading}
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
                  minLength={6}
                  disabled={loading}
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
                  disabled={loading}
                />
              </div>
            </div>
          </CardContent>
          
          <CardContent className="flex justify-end bg-muted/20 py-6 border-t">
            <Button 
              type="submit" 
              size="lg"
              className="gap-2 min-w-[220px]" 
              disabled={loading || plansLoading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Création en cours...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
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