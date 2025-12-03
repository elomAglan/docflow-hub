import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UserPlus } from 'lucide-react';

export default function Users() {
  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Gestion des Utilisateurs"
        description="Gérez les utilisateurs et leurs permissions"
        actions={
          <Button className="gap-2">
            <UserPlus className="w-4 h-4" />
            Inviter un utilisateur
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
