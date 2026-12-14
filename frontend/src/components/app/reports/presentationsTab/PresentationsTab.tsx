import { FileText } from "lucide-react";
import type { Presentation } from "../../../../types/presentation";
import type { AggregatedStats, SessionWithMetadata } from "../../../../types/reports";
import { Button } from "../../../ui/button";
import { PresentationCard } from "./PresentationCard";


interface PresentationsTabProps {
  presentations: Presentation[];
  sessions: SessionWithMetadata[];
  aggregatedStats?: AggregatedStats;
  onSelectPresentation: (presentation: Presentation) => void;
}

export function PresentationsTab({ 
  presentations, 
  sessions, 
  aggregatedStats, 
  onSelectPresentation 
}: PresentationsTabProps) {
  if (presentations.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
        <h3 className="mt-4 text-lg font-medium">Nenhuma apresentação encontrada</h3>
        <p className="text-muted-foreground">
          Tente ajustar seus filtros ou criar uma nova apresentação
        </p>
        <Button className="mt-4" onClick={() => window.location.href = "/presentations/new"}>
          Criar Apresentação
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {presentations.map((presentation) => (
        <PresentationCard
          key={presentation.id}
          presentation={presentation}
          onClick={() => onSelectPresentation(presentation)}
          stats={{
            sessions: sessions.filter((s) => s.presentationId === presentation.id).length,
            participants: aggregatedStats?.topPresentations.find((p) => p.id === presentation.id)?.participants || 0,
            responses: aggregatedStats?.topPresentations.find((p) => p.id === presentation.id)?.responses || 0,
          }}
        />
      ))}
    </div>
  );
}