import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils"; // Assure-toi d'importer cn

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  className?: string; // Ajoute cette ligne
  variant?: "default" | "success" | "warning"; // Optionnel si tu l'utilises
}

export function StatsCard({ title, value, icon: Icon, className, variant = "default" }: StatsCardProps) {
  return (
    <div className={cn(
      "p-6 rounded-2xl border bg-white shadow-sm flex items-center gap-4", 
      className // On injecte la classe reçue ici
    )}>
      <div className="p-3 rounded-xl bg-slate-50">
        <Icon className="w-5 h-5 text-slate-400" />
      </div>
      <div>
        <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">{title}</p>
        <p className="text-2xl font-black text-slate-900">{value}</p>
      </div>
    </div>
  );
}