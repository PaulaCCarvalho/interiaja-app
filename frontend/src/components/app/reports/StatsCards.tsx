import { FileText, Activity, Users, MessageSquare, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import type { AggregatedStats, StatsCardProps } from "../../../types/reports";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { cn } from "../../../lib/utils";

function StatsCard({ title, value, icon, description, trend, color }: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div
          className={cn(
            "p-2 rounded-full",
            color === "blue" && "bg-blue-100 text-blue-600",
            color === "purple" && "bg-purple-100 text-purple-600",
            color === "green" && "bg-green-100 text-green-600",
            color === "orange" && "bg-orange-100 text-orange-600"
          )}
        >
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            {trend === "up" && <ArrowUpRight className="h-4 w-4 text-green-500" />}
            {trend === "down" && <ArrowDownRight className="h-4 w-4 text-red-500" />}
            {trend === "neutral" && <Minus className="h-4 w-4 text-gray-500" />}
            <span className="text-xs text-muted-foreground">vs. período anterior</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface StatsCardsProps {
  stats: AggregatedStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        title="Total de Apresentações"
        value={stats.totalPresentations}
        icon={<FileText className="h-5 w-5" />}
        description="Apresentações criadas"
        color="blue"
      />
      <StatsCard
        title="Total de Sessões"
        value={stats.totalSessions}
        icon={<Activity className="h-5 w-5" />}
        description="Sessões realizadas"
        trend={stats.totalSessions > 10 ? "up" : "neutral"}
        color="purple"
      />
      <StatsCard
        title="Total de Participantes"
        value={stats.totalParticipants}
        icon={<Users className="h-5 w-5" />}
        description="Participantes únicos"
        trend={stats.totalParticipants > 100 ? "up" : "neutral"}
        color="green"
      />
      <StatsCard
        title="Total de Respostas"
        value={stats.totalResponses}
        icon={<MessageSquare className="h-5 w-5" />}
        description="Respostas coletadas"
        trend={stats.totalResponses > 500 ? "up" : "neutral"}
        color="orange"
      />
    </div>
  );
}