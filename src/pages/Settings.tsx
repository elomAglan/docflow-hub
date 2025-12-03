import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';

export default function Settings() {
  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Paramètres"
        description="Configuration de votre système documentaire"
      />

      <Card className="shadow-card">
        <CardContent className="p-12 text-center text-muted-foreground">
          Page en construction
        </CardContent>
      </Card>
    </div>
  );
}
