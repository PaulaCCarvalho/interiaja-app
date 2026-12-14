import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../ui/card";
import { TimelineChart } from "./TimelineChart";
import { SlideTypeDistribution } from "./SlideTypeDistribution";
import { HourlyActivity } from "./HourlyActivity";
import { TopPresentations } from "./TopPresentations";
import { StatusDistribution } from "./StatusDistribution";
import type { AggregatedStats } from "../../../../types/reports";

interface OverviewTabProps {
  stats: AggregatedStats;
}

export function OverviewTab({ stats }: OverviewTabProps) {
  return (
    <div className="space-y-3 sm:space-y-6">
      <Card>
        <CardHeader className="p-3 sm:p-6">
          <CardTitle className="text-base sm:text-lg">
            Atividade ao Longo do Tempo
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Evolução de sessões, participantes e respostas
          </CardDescription>
        </CardHeader>
        <CardContent className="p-2 sm:p-6 pt-0 sm:pt-0">
          <TimelineChart data={stats.timelineData} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-6">
        <SlideTypeDistribution data={stats.slideTypeDistribution} />
        <HourlyActivity data={stats.hourlyActivity} />
        <TopPresentations presentations={stats.topPresentations} />
        <StatusDistribution data={stats.sessionStatusDistribution} />
      </div>
    </div>
  );
}