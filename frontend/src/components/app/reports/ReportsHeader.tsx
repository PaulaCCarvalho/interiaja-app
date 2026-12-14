import { LayoutDashboard } from "lucide-react";
import { Button } from "../../ui/button";

interface ReportsHeaderProps {
  onNavigateToDashboard: () => void;
}

export function ReportsHeader({
  onNavigateToDashboard,
}: ReportsHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-600 bg-clip-text text-transparent">
            Relatórios e Análises
          </h1>
          <p className="text-muted-foreground mt-2">
            Visualize dados detalhados de todas as suas apresentações e sessões
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={onNavigateToDashboard} className="gap-2">
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}