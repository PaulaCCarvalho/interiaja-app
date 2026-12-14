import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import {
  Users,
  MessageSquare,
  Activity,
  ChevronUp,
  ChevronDown,
  Trophy,
  Loader2,
  Clock,
} from "lucide-react";
import { useState } from "react";
import type { SessionWithMetadata } from "../../../../types/reports";
import type { SlideKind } from "../../../../types/slides";
import { api } from "../../../../lib/axiosConfig";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../ui/dialog";
import { SessionStatusBadge, SlideTypeBadge } from "../Badges";
import { Card, CardContent } from "../../../ui/card";
import { Button } from "../../../ui/button";
import { Badge } from "../../../ui/badge";
import { SlideResponsesView } from "../slideResponses/SlideResponsesView";
import { cn } from "../../../../lib/utils";
import { motion, AnimatePresence } from "motion/react";

interface ApiSlide {
  id: string;
  type: SlideKind;
  question: string;
  options?: Array<{ id: string; text: string; isCorrect?: boolean }>;
  settings?: {
    scaleRange?: {
      min: number;
      max: number;
      minLabel?: string;
      maxLabel?: string;
    };
  };
}

interface ParticipantRanking {
  participantId: string;
  name: string;
  score: number;
  details: {
    totalResponses: number;
    correctAnswers: number;
    incorrectAnswers: number;
    averageResponseTime: number;
  };
}

interface RankingData {
  sessionId: string;
  participants: ParticipantRanking[];
  totalParticipants: number;
  generatedAt: string;
}

interface SessionDetailsModalProps {
  session: SessionWithMetadata | null;
  onOpenChange: (open: boolean) => void;
}

export function SessionDetailsModal({
  session,
  onOpenChange,
}: SessionDetailsModalProps) {
  const navigate = useNavigate();
  const [expandedSlides, setExpandedSlides] = useState<Set<string>>(new Set());
  const [showRanking, setShowRanking] = useState(false);

  const { data: presentation } = useQuery({
    queryKey: ["presentation", session?.presentationId],
    queryFn: async () => {
      if (!session?.presentationId) return null;
      const response = await api.get(
        `/presentations/${session.presentationId}`,
      );
      return response.data;
    },
    enabled: !!session,
  });

  const {
    data: ranking,
    isLoading: isLoadingRanking,
    refetch: refetchRanking,
  } = useQuery({
    queryKey: ["session-ranking", session?.id],
    queryFn: async () => {
      if (!session?.id) return null;
      const response = await api.get(`/sessions/${session.id}/ranking`);
      return response.data as RankingData;
    },
    enabled: !!session && showRanking,
  });

  const toggleSlide = (slideId: string) => {
    setExpandedSlides((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(slideId)) newSet.delete(slideId);
      else newSet.add(slideId);
      return newSet;
    });
  };

  const handleToggleRanking = () => {
    setShowRanking(!showRanking);
    if (!showRanking && session?.id) refetchRanking();
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 0) return "0s";
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getMedalColor = (index: number) => {
    switch (index) {
      case 0:
        return "text-yellow-500";
      case 1:
        return "text-gray-400";
      case 2:
        return "text-amber-700";
      default:
        return "text-gray-300";
    }
  };

  if (!session) return null;

  return (
    <Dialog open={!!session} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:max-w-5xl lg:max-w-7xl max-h-[90vh] overflow-hidden flex flex-col bg-white shadow-xl rounded-xl p-0">
        <DialogHeader className="pb-3 border-b shrink-0 px-3 sm:px-6 pt-3 sm:pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 pr-8">
            <div className="min-w-0">
              <DialogTitle className="text-sm sm:text-xl flex flex-wrap items-center gap-1.5 sm:gap-4">
                <span>Sessão com código:</span>
                <Badge
                  variant={"outline"}
                  className="text-sm sm:text-lg font-mono bg-amber-50"
                >
                  {session.code}
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm mt-1">
                <span className="font-bold mr-1">Iniciada em: </span>
                {format(
                  parseISO(session.createdAt),
                  "dd 'de' MMMM 'de' yyyy 'às' HH:mm",
                  { locale: ptBR },
                )}
              </DialogDescription>
            </div>

            <Button
              variant={showRanking ? "default" : "outline"}
              onClick={handleToggleRanking}
              className={cn(
                "gap-2 shrink-0 w-full sm:w-auto text-xs sm:text-sm h-8 sm:h-9",
                showRanking &&
                  "bg-gradient-to-r from-purple-700 to-purple-700 text-white",
              )}
            >
              <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {showRanking ? "Ocultar Ranking" : "Ver Ranking"}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4">
          <div className="space-y-4 sm:space-y-6">
            {/* Grid status (4 -> 1/2 no mobile) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
              <div className="space-y-1 sm:space-y-2">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Status
                </p>
                <SessionStatusBadge status={session.status} />
              </div>
              <div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Término
                </p>
                <p className="font-medium text-xs sm:text-sm">
                  {session.endedAt
                    ? format(
                        parseISO(session.endedAt),
                        "dd/MM/yyyy 'às' HH:mm",
                        { locale: ptBR },
                      )
                    : "Em andamento"}
                </p>
              </div>
              <div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Apresentação
                </p>
                <p className="font-medium text-xs sm:text-sm break-words">
                  {presentation?.title || "Carregando..."}
                </p>
              </div>
            </div>

            {/* Cards de métricas: 1 coluna no mobile, 3 no desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
              <Card className="relative overflow-hidden shadow-sm border-2 border-blue-200 bg-gradient-to-tr from-blue-50 to-blue-100">
                <CardContent className="flex items-center justify-between p-3 sm:p-5">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-md font-medium text-blue-700">
                      Participantes
                    </p>
                    <div className="text-2xl sm:text-4xl font-bold text-blue-900 mt-1">
                      {session.participants?.length ||
                        session._count?.participants ||
                        0}
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-blue-200/50 shrink-0">
                    <Users className="h-6 w-6 sm:h-10 sm:w-10 text-blue-800" />
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-sm border-2 border-emerald-200 bg-gradient-to-tr from-emerald-50 to-emerald-100">
                <CardContent className="flex items-center justify-between p-3 sm:p-5">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-md font-medium text-emerald-700">
                      Respostas
                    </p>
                    <div className="text-2xl sm:text-4xl font-bold text-emerald-900 mt-1">
                      {session.metadata?.totalResponses || 0}
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-emerald-200/50 shrink-0">
                    <MessageSquare className="h-6 w-6 sm:h-10 sm:w-10 text-emerald-800" />
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-sm border-2 border-purple-200 bg-gradient-to-tr from-purple-50 to-purple-100">
                <CardContent className="p-3 sm:p-5 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-md font-medium text-purple-700">
                      Slides com Respostas
                    </p>
                    <div className="text-2xl sm:text-4xl font-bold text-purple-900 mt-1">
                      {session.metadata?.slidesWithResponses || 0}
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-purple-200/50 shrink-0">
                    <Activity className="h-6 w-6 sm:h-10 sm:w-10 text-purple-800" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Ranking */}
            <AnimatePresence>
              {showRanking && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <Card className="border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50">
                    <CardContent className="px-2 sm:px-4 py-3 sm:py-4">
                      <div className="flex items-center justify-between mb-3 sm:mb-4 flex-wrap gap-2">
                        <h3 className="text-sm sm:text-lg font-bold flex items-center gap-2">
                          <Trophy className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />
                          Ranking da Sessão
                        </h3>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => refetchRanking()}
                          disabled={isLoadingRanking}
                          className="text-xs"
                        >
                          {isLoadingRanking ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Atualizar"
                          )}
                        </Button>
                      </div>

                      {isLoadingRanking ? (
                        <div className="flex items-center justify-center py-8 sm:py-12">
                          <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 animate-spin text-amber-500" />
                          <span className="ml-2 sm:ml-3 text-xs sm:text-sm text-gray-600">
                            Carregando ranking...
                          </span>
                        </div>
                      ) : ranking?.participants?.length ? (
                        <div className="space-y-1.5 sm:space-y-2 max-h-80 overflow-y-auto pr-1 sm:pr-2">
                          {ranking.participants.map((participant, index) => (
                            <motion.div
                              key={participant.participantId}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className={cn(
                                "p-2 sm:p-3 rounded-lg flex items-center justify-between gap-2",
                                index === 0
                                  ? "bg-gradient-to-r from-yellow-100 to-amber-100 border border-yellow-300"
                                  : "bg-white border border-gray-200",
                              )}
                            >
                              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                                <div
                                  className={cn(
                                    "w-6 sm:w-8 text-center font-bold text-xs sm:text-sm shrink-0",
                                    getMedalColor(index),
                                  )}
                                >
                                  {index === 0
                                    ? "🥇"
                                    : index === 1
                                      ? "🥈"
                                      : index === 2
                                        ? "🥉"
                                        : `#${index + 1}`}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-xs sm:text-sm truncate">
                                    {participant.name}
                                  </p>
                                  <div className="flex items-center gap-1.5 sm:gap-3 text-[10px] sm:text-xs text-gray-500 flex-wrap">
                                    <span className="text-emerald-600">
                                      ✓ {participant.details.correctAnswers}{" "}
                                      acertos
                                    </span>
                                    <span className="text-red-600">
                                      ✗ {participant.details.incorrectAnswers}{" "}
                                      erros
                                    </span>
                                    <span className="flex items-center">
                                      <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-0.5" />
                                      {formatTime(
                                        participant.details
                                          .averageResponseTime,
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <Badge
                                className={cn(
                                  "text-xs sm:text-lg px-2 sm:px-3 py-0.5 sm:py-1 shrink-0",
                                  index === 0 &&
                                    "bg-yellow-500 text-white",
                                )}
                              >
                                {participant.score} pts
                              </Badge>
                            </motion.div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 sm:py-8 text-gray-500">
                          <Trophy className="h-8 w-8 sm:h-10 sm:w-10 mx-auto text-gray-300 mb-2" />
                          <p className="text-xs sm:text-sm">
                            Nenhum dado de ranking disponível
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {presentation?.slides && (
              <div>
                <h3 className="font-medium mb-2 sm:mb-3 flex items-center gap-2 text-xs sm:text-sm flex-wrap">
                  <Activity className="h-4 w-4 text-gray-500" />
                  Respostas por Slide
                  <Badge variant="secondary" className="ml-1 sm:ml-2 text-xs">
                    {presentation.slides.length}
                  </Badge>
                </h3>
                <div className="space-y-2 sm:space-y-3">
                  {presentation.slides.map((slide: ApiSlide) => {
                    const isExpanded = expandedSlides.has(slide.id);

                    return (
                      <Card key={slide.id} className="overflow-hidden">
                        <div
                          className="p-2 sm:p-4 cursor-pointer flex items-center justify-between gap-2"
                          onClick={() => toggleSlide(slide.id)}
                        >
                          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                            <SlideTypeBadge type={slide.type} />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate text-xs sm:text-sm">
                                {slide.question}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="shrink-0 ml-1 text-xs"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5 mr-0.5 sm:mr-1" />
                                <span className="hidden sm:inline">Ocultar</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5 mr-0.5 sm:mr-1" />
                                <span className="hidden sm:inline">
                                  Ver respostas
                                </span>
                                <span className="sm:hidden">Ver</span>
                              </>
                            )}
                          </Button>
                        </div>

                        {isExpanded && (
                          <div className="border-t p-2 sm:p-4 bg-gray-50/50">
                            <SlideResponsesView
                              sessionId={session.id}
                              slideId={slide.id}
                              slideType={slide.type}
                              slideQuestion={slide.question}
                              correctOptionId={
                                slide.options?.find((opt) => opt.isCorrect)?.id
                              }
                              scaleRange={slide.settings?.scaleRange}
                            />
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t shrink-0 px-3 sm:px-6 pb-3 sm:pb-6 flex-col-reverse sm:flex-row gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Fechar
          </Button>
          <Button
            onClick={() => navigate(`/presentation/edit/${presentation?.id}`)}
            className="gap-2 w-full sm:w-auto"
          >
            Ver Apresentação
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}