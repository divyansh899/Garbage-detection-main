import { Recycle, PackageOpen, Factory, Leaf, HelpCircle, Trash2, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface ClassificationResultProps {
  category: string;
  confidence: number;
  description?: string;
}

const categoryIcons = {
  trash: Trash2,
  'not trash': Recycle,
  // Keep old categories for backward compatibility
  plastic: PackageOpen,
  paper: Recycle,
  cardboard: Recycle,
  metal: Factory,
  glass: HelpCircle,
  organic: Leaf,
  other: HelpCircle,
};

const categoryColors = {
  trash: "text-red-600",
  'not trash': "text-green-600",
  // Keep old categories for backward compatibility
  plastic: "text-secondary",
  paper: "text-accent",
  cardboard: "text-accent",
  metal: "text-muted-foreground",
  glass: "text-foreground",
  organic: "text-primary",
  other: "text-foreground",
};

export const ClassificationResult = ({ category, confidence, description }: ClassificationResultProps) => {
  const Icon = categoryIcons[category as keyof typeof categoryIcons] || HelpCircle;
  const colorClass = categoryColors[category as keyof typeof categoryColors] || "text-foreground";

  return (
    <Card className="p-8 animate-scale-in shadow-glow border-2">
      <div className="space-y-6">
        <div className="flex items-center justify-center">
          <div className={cn("p-6 rounded-full bg-primary/10", colorClass)}>
            <Icon className="w-16 h-16" />
          </div>
        </div>
        
        <div className="text-center space-y-2">
          <h3 className="text-3xl font-bold capitalize">
            {category === 'not trash' ? 'Recyclable' : category}
          </h3>
          {description && (
            <p className="text-muted-foreground text-lg">{description}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Confidence</span>
            <span className="font-semibold">{confidence}%</span>
          </div>
          <Progress value={confidence} className="h-3" />
        </div>
      </div>
    </Card>
  );
};

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}
