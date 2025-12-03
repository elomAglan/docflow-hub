import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function Roles() {
  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Gestion des Rôles"
        description="Configurez les rôles et permissions"
        actions={
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Créer un rôle
          </Button>
        }
      />

      <Card className="shadow-card">
        <CardContent className="p-12 text-center text-muted-foreground">
          Page en construction
        </CardContent>
      </Card>
    </div>
  );
}
