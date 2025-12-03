import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';

export default function Audit() {
  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Journal d'Audit"
        description="Historique complet des actions système"
        actions={
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Exporter CSV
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
