import { Activity, AtSign, Phone, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";

type Props = {
  stats: {
    total: number;
    withEmail: number;
    withPhone: number;
    withSocial: number;
  };
};

export function StatStrip({ stats }: Props) {
  const items = [
    { label: "Resultados", value: stats.total, icon: Activity },
    { label: "Correos", value: stats.withEmail, icon: AtSign },
    { label: "Teléfonos", value: stats.withPhone, icon: Phone },
    { label: "Social", value: stats.withSocial, icon: Share2 }
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="flex items-center gap-3 p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/12 text-primary">
            <item.icon className="h-4 w-4" />
          </div>
          <div>
            <div className="text-2xl font-semibold">{item.value}</div>
            <div className="text-xs text-muted-foreground">{item.label}</div>
          </div>
        </Card>
      ))}
    </div>
  );
}
