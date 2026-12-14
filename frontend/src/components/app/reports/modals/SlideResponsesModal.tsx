import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../ui/dialog";
import { ScrollArea } from "../../../ui/scroll-area";
import { Skeleton } from "../../../ui/skeleton";
import { Eye } from "lucide-react";
import { api } from "../../../../lib/axiosConfig";
import type { SlideKind } from "../../../../types/slides";
import type { SessionWithMetadata } from "../../../../types/reports";
import { SlideResponsesView } from "../slideResponses/SlideResponsesView";
import { Badge } from "../../../ui/badge";
import { Button } from "../../../ui/button";
import { useState } from "react";
import { SlideTypeBadge } from "../Badges";
import { SessionDetailsModal } from "./SessionDetailsModal";

interface SlideResponsesModalProps {
  slide: {
    id: string;
    type: SlideKind;
    question: string;
    presentationId: string;
    presentationTitle: string;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SlideResponsesModal({
  slide,
  open,
  onOpenChange,
}: SlideResponsesModalProps) {
  const [selectedSession, setSelectedSession] =
    useState<SessionWithMetadata | null>(null);
  const [, setSessionModalOpen] = useState(false);

  const { data: sessions, isLoading: isLoadingSessions } = useQuery({
    queryKey: ["slide-sessions-full", slide?.id],
    queryFn: async () => {
      if (!slide?.id) return [];
      const response = await api.get(
        `/reports/slides/${slide.id}/sessions/full`,
      );
      return response.data as SessionWithMetadata[];
    },
    enabled: !!slide && open,
  });

  const handleViewSession = (session: SessionWithMetadata) => {
    setSelectedSession(session);
    setSessionModalOpen(true);
  };

  const handleSessionModalClose = (open: boolean) => {
    setSessionModalOpen(open);
    if (!open) {
      setTimeout(() => {
        if (!open) setSelectedSession(null);
      }, 300);
    }
  };

  if (!slide) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:max-w-5xl lg:max-w-7xl max-h-[90vh] overflow-y-auto bg-neutral-50 shadow-xl rounded-xl">
          <DialogHeader className="pb-2 sm:pb-4">
            <DialogTitle className="flex flex-wrap items-center gap-2 text-sm sm:text-base pr-8">
              <span>Respostas do Slide do tipo: </span>
              <SlideTypeBadge type={slide.type} />
            </DialogTitle>
            <DialogDescription className="space-y-1 mt-1">
              <p className="text-xs sm:text-sm text-muted-foreground break-words">
                <strong>Título da apresentação: </strong>{" "}
                {slide.presentationTitle}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground break-words">
                <strong>Pergunta: </strong> {slide.question}
              </p>
            </DialogDescription>
          </DialogHeader>

          {isLoadingSessions ? (
            <div className="space-y-3 sm:space-y-4">
              <Skeleton className="h-24 sm:h-32 w-full" />
              <Skeleton className="h-24 sm:h-32 w-full" />
              <Skeleton className="h-24 sm:h-32 w-full" />
            </div>
          ) : sessions?.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-xs sm:text-sm text-muted-foreground">
              Nenhuma resposta para este slide
            </div>
          ) : (
            <ScrollArea className="h-[60vh] sm:h-[500px] pr-2 sm:pr-4">
              <div className="space-y-4 sm:space-y-6">
                {sessions?.map((session) => (
                  <div key={session.id} className="space-y-2 sm:space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sticky top-0 border-b-2 border-primary bg-neutral-50 py-2 z-10">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className="font-mono text-xs sm:text-sm"
                        >
                          Sessão {session.code}
                        </Badge>
                        <span className="text-[10px] sm:text-xs text-muted-foreground">
                          <strong>Iniciada em: </strong>
                          {format(
                            parseISO(session.createdAt),
                            "dd/MM/yyyy HH:mm",
                          )}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewSession(session)}
                        className="gap-1.5 text-xs w-full sm:w-auto"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver sessão completa
                      </Button>
                    </div>

                    <div className="sm:pl-4">
                      <SlideResponsesView
                        sessionId={session.id}
                        slideId={slide.id}
                        slideType={slide.type}
                        slideQuestion={slide.question}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      <SessionDetailsModal
        session={selectedSession}
        onOpenChange={handleSessionModalClose}
      />
    </>
  );
}