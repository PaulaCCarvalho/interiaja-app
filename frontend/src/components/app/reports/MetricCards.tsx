import { Users, MessageSquare, TrendingUp, Clock } from "lucide-react";
import { Card, CardContent } from "../../ui/card";
import { cn } from "../../../lib/utils";
import type { AggregatedStats, MetricCardProps } from "../../../types/reports";

function MetricCard({ title, value, icon, suffix, description, color }: MetricCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <div
            className={cn(
              "p-1.5 rounded-full",
              color === "blue" && "bg-blue-100 text-blue-600",
              color === "green" && "bg-green-100 text-green-600",
              color === "purple" && "bg-purple-100 text-purple-600",
              color === "orange" && "bg-orange-100 text-orange-600"
            )}
          >
            {icon}
          </div>
          <span className="text-sm">{title}</span>
        </div>
        <div className="text-3xl font-bold">
          {value}
          {suffix && <span className="text-sm font-normal text-muted-foreground ml-1">{suffix}</span>}
        </div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  );
}

interface MetricCardsProps {
  stats: AggregatedStats;
}

export function MetricCards({ stats }: MetricCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title="Média de Participantes/Sessão"
        value={stats.averageParticipantsPerSession.toFixed(1)}
        icon={<Users className="h-4 w-4" />}
        suffix="participantes"
        color="blue"
      />
      <MetricCard
        title="Média de Respostas/Sessão"
        value={stats.averageResponsesPerSession.toFixed(1)}
        icon={<MessageSquare className="h-4 w-4" />}
        suffix="respostas"
        color="green"
      />
      <MetricCard
        title="Taxa de Resposta"
        value={`${stats.responseRate.toFixed(1)}%`}
        icon={<TrendingUp className="h-4 w-4" />}
        description="Respostas por participante"
        color="purple"
      />
      <MetricCard
        title="Horário Mais Ativo"
        value={`${stats.mostActiveHour}:00`}
        icon={<Clock className="h-4 w-4" />}
        description={stats.mostActiveDay}
        color="orange"
      />
    </div>
  );
}