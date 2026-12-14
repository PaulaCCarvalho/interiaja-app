import { format, formatDistance, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../ui/card";
import type { Presentation } from "../../../../types/presentation";

interface PresentationCardProps {
  presentation: Presentation;
  onClick: () => void;
  stats: {
    sessions: number;
    participants: number;
    responses: number;
  };
}

export function PresentationCard({ presentation, onClick, stats }: PresentationCardProps) {
  return (
    <Card className="cursor-pointer hover:shadow-lg transition-all duration-200" onClick={onClick}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{presentation.title}</CardTitle>
        <CardDescription>{presentation.slides?.length || 0} slides</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-2xl font-bold">{stats.sessions}</p>
            <p className="text-xs text-muted-foreground">Sessões</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{stats.participants}</p>
            <p className="text-xs text-muted-foreground">Participantes</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{stats.responses}</p>
            <p className="text-xs text-muted-foreground">Respostas</p>
          </div>
        </div>
        <div className="flex items-center justify-between mt-4 text-xs text-muted-foreground">
          <span>Criada em {format(parseISO(presentation.createdAt), "dd/MM/yyyy")}</span>
          <span>
            Atualizada{" "}
            {formatDistance(parseISO(presentation.updatedAt), new Date(), {
              addSuffix: true,
              locale: ptBR,
            })}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}