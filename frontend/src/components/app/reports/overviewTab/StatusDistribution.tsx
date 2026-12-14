import type { SessionStatus } from "../../../../types/session";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../ui/card";
import { Progress } from "../../../ui/progress";

interface StatusDistributionProps {
  data: Array<{
    status: SessionStatus;
    count: number;
  }>;
}

const statusMap: Record<
  SessionStatus,
  { label: string; description: string }
> = {
  ACTIVE: {
    label: "Ativas",
    description: "Sessões que estão acontecendo neste momento.",
  },
  CLOSED: {
    label: "Encerradas",
    description: "Sessões finalizadas manualmente pelo professor.",
  },
  ARCHIVED: {
    label: "Arquivadas",
    description: "Sessões antigas com dados salvos para consulta.",
  },
  EXPIRED: {
    label: "Expiradas",
    description: "Sessões que expiraram automaticamente sem interação.",
  },
};

export function StatusDistribution({ data }: StatusDistributionProps) {
  const total = data.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <Card>
      <CardHeader className="p-3 sm:p-6">
        <CardTitle className="text-base sm:text-lg">
          Status das Sessões
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Visualize como suas sessões estão distribuídas de acordo com o estado
          atual. Isso ajuda a entender quantas estão ativas, encerradas ou
          apenas armazenadas.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
        {total === 0 ? (
          <p className="text-xs sm:text-sm text-muted-foreground">
            Nenhuma sessão encontrada para o período selecionado.
          </p>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {data.map((item) => {
              const percentage =
                total > 0 ? (item.count / total) * 100 : 0;
              const statusInfo = statusMap[item.status];

              return (
                <div key={item.status} className="space-y-1.5 sm:space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium">
                        {statusInfo.label}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        {statusInfo.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs sm:text-sm font-semibold">
                        {item.count}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        {percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <Progress value={percentage} className="h-1.5 sm:h-2" />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}