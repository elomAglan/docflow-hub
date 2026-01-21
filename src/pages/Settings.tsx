import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Settings as SettingsIcon, 
  HardDrive, 
  Save,
  Building2,
  CreditCard,
  CheckCircle2,
  Phone,
  Loader2,
  Users // Ajout de l'icône Users
} from 'lucide-react';

import { companiesService, Company } from '@/services/companies.service';
import { DashboardService } from '@/services/Dashboard.service';
import { authService } from '@/services/authService';

const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Octets';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go', 'To', 'Po'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export default function Settings() {
  const [company, setCompany] = useState<Company | null>(null);
  const [storageUsed, setStorageUsed] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: ''
  });

  useEffect(() => {
    async function loadAllData() {
      try {
        const companyData = await companiesService.getMyCompany();
        setCompany(companyData);
        setFormData({
          name: companyData.name,
          phone: companyData.phone || ''
        });

        const user = authService.getUser();
        if (user?.company?.id) {
          const dashData = await DashboardService.getCompanyDashboard(user.company.id);
          setStorageUsed(dashData.stats.storageUsed);
        }
      } catch (error) {
        console.error("Erreur chargement:", error);
      } finally {
        setLoading(false);
      }
    }
    loadAllData();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await companiesService.updateMyCompany({
        name: formData.name,
        phone: formData.phone
      });
      setCompany(updated);
    } catch (error) {
      console.error("Erreur mise à jour:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6 text-center">Chargement...</div>;

  // --- CALCULS DES QUOTAS ---
  const storageLimit = company?.plan.storageLimit || 0;
  const storagePercentage = storageLimit > 0 ? Math.min((storageUsed / storageLimit) * 100, 100) : 0;

  const currentUsers = company?.usersCount || 0;
  const maxUsers = company?.plan.maxUsers || 0;
  const userPercentage = maxUsers > 0 ? Math.min((currentUsers / maxUsers) * 100, 100) : 0;

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Paramètres"
        description="Gérez votre organisation et vos quotas"
        actions={
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Enregistrer
          </Button>
        }
      />

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full max-w-xl grid-cols-3 mb-8">
          <TabsTrigger value="general" className="gap-2"><SettingsIcon className="w-4 h-4"/> Général</TabsTrigger>
          <TabsTrigger value="storage" className="gap-2"><HardDrive className="w-4 h-4"/> Stockage</TabsTrigger>
          <TabsTrigger value="billing" className="gap-2"><CreditCard className="w-4 h-4"/> Abonnement</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader><CardTitle>Informations</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label>Nom de l'entreprise</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="pl-10" />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Téléphone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="pl-10" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="storage">
          <Card>
            <CardHeader><CardTitle>Utilisation du Stockage</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Utilisé : <strong>{formatBytes(storageUsed)}</strong></span>
                  <span>Total : {formatBytes(storageLimit)}</span>
                </div>
                <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all ${storagePercentage > 90 ? 'bg-red-500' : 'bg-blue-500'}`}
                    style={{ width: `${storagePercentage}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-right">{storagePercentage.toFixed(1)}% utilisé</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing">
          <div className="grid gap-6">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <div className="flex justify-between">
                  <CardTitle className="text-xl">Plan {company?.plan.name}</CardTitle>
                  <span className="font-bold text-lg">{company?.plan.monthlyPrice}€/mois</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* --- SECTIONS QUOTAS UTILISATEURS --- */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span>Utilisateurs atteints</span>
                    </div>
                    <span className="font-medium">{currentUsers} / {maxUsers}</span>
                  </div>
                  <div className="w-full h-2 bg-background rounded-full overflow-hidden border">
                    <div 
                      className={`h-full transition-all ${userPercentage > 90 ? 'bg-orange-500' : 'bg-green-500'}`}
                      style={{ width: `${userPercentage}%` }}
                    />
                  </div>
                  {userPercentage >= 100 && (
                    <p className="text-[10px] text-red-500 font-bold">Limite d'utilisateurs atteinte !</p>
                  )}
                </div>

                <ul className="space-y-2 pt-4 border-t">
                  <li className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-primary" /> Stockage total : {formatBytes(storageLimit)}
                  </li>
                  <li className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-primary" /> Support inclus
                  </li>
                </ul>
              </CardContent>
              <CardFooter className="bg-background/50 border-t pt-4 flex justify-between">
                <p className="text-xs text-muted-foreground italic">Facturé tous les {company?.plan.durationDays} jours</p>
                <Button variant="outline" size="sm">Changer de forfait</Button>
              </CardFooter>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}