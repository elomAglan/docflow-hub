import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { 
  Settings as SettingsIcon, 
  Bell, 
  ShieldCheck, // ✅ Correction : ShieldCheck au lieu de ShieldLock
  HardDrive, 
  Globe, 
  Save,
  Building2
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default function Settings() {
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    setLoading(true);
    // Simulation d'enregistrement (API call)
    setTimeout(() => {
      setLoading(false);
      // Ici vous pourriez ajouter un toast de succès
    }, 1000);
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Paramètres"
        description="Configuration globale de votre plateforme de gestion documentaire"
        actions={
          <Button onClick={handleSave} disabled={loading} className="gap-2">
            <Save className="w-4 h-4" />
            {loading ? "Enregistrement..." : "Enregistrer les modifications"}
          </Button>
        }
      />

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full max-w-2xl grid-cols-4 mb-8">
          <TabsTrigger value="general" className="gap-2">
            <SettingsIcon className="w-4 h-4" /> Général
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <ShieldCheck className="w-4 h-4" /> Sécurité
          </TabsTrigger>
          <TabsTrigger value="storage" className="gap-2">
            <HardDrive className="w-4 h-4" /> Stockage
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="w-4 h-4" /> Alertes
          </TabsTrigger>
        </TabsList>

        {/* --- Onglet Général --- */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>Informations de l'Organisation</CardTitle>
              <CardDescription>Configurez l'identité de votre instance documentaire.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="org-name">Nom de l'entreprise</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="org-name" defaultValue="Ma Société SAS" className="pl-10" />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="timezone">Fuseau horaire</Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="timezone" defaultValue="(GMT+01:00) Paris" className="pl-10" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- Onglet Sécurité --- */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Sécurité & Authentification</CardTitle>
              <CardDescription>Gérez les politiques de protection des données.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Authentification à deux facteurs (2FA)</Label>
                  <p className="text-sm text-muted-foreground">Exiger une validation par code pour les administrateurs.</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Expiration de session</Label>
                  <p className="text-sm text-muted-foreground">Déconnexion automatique après 2 heures d'inactivité.</p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- Onglet Stockage --- */}
        <TabsContent value="storage">
          <Card>
            <CardHeader>
              <CardTitle>Limites & Quotas</CardTitle>
              <CardDescription>Visualisez et gérez l'espace disque utilisé.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4">
                <div className="flex justify-between text-sm mb-2">
                  <span>Espace utilisé</span>
                  <span className="font-medium">45.2 GB / 100 GB</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full w-[45%]" />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="max-size">Taille max par fichier (Mo)</Label>
                <Input id="max-size" type="number" defaultValue="50" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="allowed-ext">Formats de fichiers autorisés</Label>
                <Input id="allowed-ext" defaultValue=".pdf, .docx, .xlsx, .jpg" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- Onglet Notifications --- */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Alertes Système</CardTitle>
              <CardDescription>Configurez les déclencheurs d'emails automatiques.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex-1">Nouveau document uploadé</Label>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <Label className="flex-1">Document supprimé (Corbeille)</Label>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <Label className="flex-1">Alertes de connexion suspecte</Label>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}