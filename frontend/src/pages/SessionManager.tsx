/* eslint-disable @typescript-eslint/no-explicit-any */
import { useNavigate, useParams } from "react-router-dom";
import { usePresentation } from "../contexts/presentation";
import { useSession } from "../contexts/session/useSession";
import { useActiveSession } from "../hooks/useActiveSession";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Play,
  Users,
  Presentation,
  Calendar,
  Clock,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { motion } from "motion/react";
import { FullScreenPresentation } from "../components/app/session/FullScreenPresentation";
import { websocketService } from "../services/websocketService";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../components/ui/tooltip";
import { isFlashcardSlide } from "../types/slides";
import {
  collectFlashcardUniqueParticipantIds,
  resolveFlashcardUniqueParticipants,
} from "../types/session";
import { api } from "../lib/axiosConfig";
import { sessionSyncService } from "@/services/sessionSyncService";

// Tipo para a sessão ativa
interface ActiveSessionType {
  id: string;
  code: string;
  createdAt: string;
  lastActivityAt?: string;
  _count?: {
    participants?: number;
  };
  participants?: unknown[];
}

export const SessionManager: React.FC = () => {
  const { presentationId } = useParams<{ presentationId: string }>();

  const { presentation } = usePresentation();

  const {
    session,
    isSessionActive,
    stats,
    startSession,
    endSession,
    changeSlide,
    currentSlideId,
    isStartingSession,
    isEndingSession,
    isChangingSlide,
    loadSessionById,
    connectedParticipantsData,
    getSlideStats,
    currentSlideStats,
    slideStats,
    getResponseCountForSlide,
    getAllResponsesForSlide,
    isLoadingSessionData: isLoadingSessionDataFromHook,
  } = useSession();

  const {
    activeSession,
    isLoading: isLoadingActiveSession,
    checkActiveSession,
  } = useActiveSession(presentationId);

  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [manualRefresh, setManualRefresh] = useState(0);
  const [isConnectingWebSocket, setIsConnectingWebSocket] = useState(false);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [isLoadingOperation, setIsLoadingOperation] = useState(false);
  const [loadedFlashcardStats, setLoadedFlashcardStats] = useState<
    Record<string, any>
  >({});
  const [isLoadingFullSession, setIsLoadingFullSession] = useState(false);
  const navigate = useNavigate();

  const currentSlide = useMemo(() => {
    const slideId = currentSlideId || session?.currentSlideId;

    if (!slideId) {
      return presentation?.slides?.[0] || null;
    }

    const slide = presentation?.slides?.find((slide) => slide.id === slideId);

    return slide || presentation?.slides?.[0] || null;
  }, [currentSlideId, session?.currentSlideId, presentation?.slides]);

  const currentSlideIndex = useMemo(() => {
    if (!currentSlide) return 0;
    const index =
      presentation?.slides?.findIndex(
        (slide) => slide.id === currentSlide.id,
      ) ?? 0;
    return Math.max(0, index);
  }, [currentSlide, presentation?.slides]);

  const getFlashcardSourcesForSlide = useCallback(
    (slideId: string) => [
      loadedFlashcardStats[slideId],
      slideStats?.[slideId],
      slideId === currentSlide?.id ? currentSlideStats : null,
      getSlideStats?.(slideId),
    ],
    [
      loadedFlashcardStats,
      slideStats,
      currentSlide?.id,
      currentSlideStats,
      getSlideStats,
    ],
  );

  useEffect(() => {
    if (isPresentationMode && session?.id && isSessionActive) {
      setTimeout(() => {
        sessionSyncService.requestFullSync();
      }, 1000);
    }
  }, [isPresentationMode, session?.id, isSessionActive]);

  const countUniqueForSlide = useCallback(
    (slideId: string, isFlashcard: boolean) => {
      const fromResponses = getResponseCountForSlide?.(slideId) ?? 0;

      if (!isFlashcard) {
        const statsData = slideStats?.[slideId];
        return Math.max(fromResponses, statsData?.totalResponses ?? 0);
      }

      return resolveFlashcardUniqueParticipants(
        getFlashcardSourcesForSlide(slideId),
        fromResponses,
      );
    },
    [
      getResponseCountForSlide,
      slideStats,
      getFlashcardSourcesForSlide,
    ],
  );

  const currentSlideUniqueParticipants = useMemo(() => {
    if (!currentSlide?.id) return 0;
    return countUniqueForSlide(
      currentSlide.id,
      isFlashcardSlide(currentSlide as any),
    );
  }, [currentSlide, countUniqueForSlide]);

  const sessionTotalUniqueParticipants = useMemo(() => {
    let total = 0;

    presentation?.slides?.forEach((slide) => {
      total += countUniqueForSlide(
        slide.id,
        isFlashcardSlide(slide as any),
      );
    });

    return total;
  }, [presentation?.slides, countUniqueForSlide]);

  const totalUniqueParticipantsInSession = useMemo(() => {
    const allParticipants = new Set<string>();

    presentation?.slides?.forEach((slide) => {
      if (!isFlashcardSlide(slide as any)) return;

      for (const source of getFlashcardSourcesForSlide(slide.id)) {
        collectFlashcardUniqueParticipantIds(source).forEach((pid) =>
          allParticipants.add(pid),
        );
      }

      getAllResponsesForSlide?.(slide.id)?.forEach((response) => {
        if (response.participantId) {
          allParticipants.add(response.participantId);
        }
      });
    });

    if (allParticipants.size > 0) return allParticipants.size;

    return sessionTotalUniqueParticipants;
  }, [
    presentation?.slides,
    getFlashcardSourcesForSlide,
    getAllResponsesForSlide,
    sessionTotalUniqueParticipants,
  ]);

  const totalSlides = presentation?.slides?.length || 0;
  const canGoNext = currentSlideIndex < totalSlides - 1;
  const canGoPrevious = currentSlideIndex > 0;

  useEffect(() => {
    const handleStatsUpdated = (data: {
      sessionId: string;
      slideId: string;
      stats: any;
      type: string;
    }) => {
      if (data.type === "FLASHCARD") {
        setLoadedFlashcardStats((prev) => ({
          ...prev,
          [data.slideId]: data.stats,
        }));
        setManualRefresh((prev) => prev + 1);
      }
    };

    websocketService.on("stats_updated", handleStatsUpdated);

    return () => {
      websocketService.off("stats_updated", handleStatsUpdated);
    };
  }, []);

  useEffect(() => {
    (window as any).__updateFlashcardStats = (slideId: string, stats: any) => {
      setLoadedFlashcardStats((prev) => ({
        ...prev,
        [slideId]: stats,
      }));
    };

    return () => {
      delete (window as any).__updateFlashcardStats;
    };
  }, []);

  const connectTeacherToWebSocket = useCallback(async () => {
    if (!session?.id || !isSessionActive || isConnectingWebSocket) {
      return;
    }

    try {
      setIsConnectingWebSocket(true);

      if (websocketService.isConnected()) {
        websocketService.teacherJoinSession(session.id);
      } else {
        await websocketService.connect();
        websocketService.teacherJoinSession(session.id);
      }
    } catch (error) {
      console.error("Erro ao conectar professor ao WebSocket:", error);
    } finally {
      setIsConnectingWebSocket(false);
    }
  }, [session?.id, isSessionActive, isConnectingWebSocket]);

  useEffect(() => {
    if (presentationId && presentation?.slides?.length && !hasCheckedSession) {
      setHasCheckedSession(true);
    }
  }, [
    presentationId,
    presentation?.slides,
    activeSession,
    session?.id,
    isStartingSession,
    hasCheckedSession,
  ]);

  useEffect(() => {
    if (session?.id && isSessionActive) {
      connectTeacherToWebSocket();
    }
  }, [session?.id, isSessionActive, connectTeacherToWebSocket]);

  useEffect(() => {
    const handleSlideChanged = () => {
      setManualRefresh((prev) => prev + 1);
    };

    websocketService.on("slide_changed", handleSlideChanged);

    return () => {
      websocketService.off("slide_changed", handleSlideChanged);
    };
  }, []);

  const getFirstSlideId = useCallback((): string | undefined => {
    if (!presentation?.slides?.length) return undefined;

    const sortedSlides = [...presentation.slides].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );

    const firstSlide = sortedSlides[0];

    return firstSlide?.id;
  }, [presentation?.slides]);

  const handleStartNewSession = useCallback(async () => {
    if (!presentationId) return;

    setStartError(null);
    setIsLoadingOperation(true);
    setIsPresentationMode(false);

    try {
      const previousSessionId = session?.id || activeSession?.id;

      if (previousSessionId && (isSessionActive || activeSession)) {
        try {
          await api.post(`/sessions/${previousSessionId}/end`);
          await new Promise((resolve) => setTimeout(resolve, 500));
        } catch (endError) {
          console.warn("[SESSION] Falha ao encerrar sessão anterior:", endError);
        }
      }

      const newSession = await startSession(presentationId);

      if (!newSession?.id) {
        throw new Error("Falha ao criar sessão - ID não retornado");
      }

      await loadSessionById(newSession.id);
      await checkActiveSession();

      const sessionId = newSession.id;
      const firstSlideId = getFirstSlideId();

      if (!firstSlideId) {
        throw new Error("Apresentação não tem slides");
      }

      if (!websocketService.isConnected()) {
        await websocketService.connect();
      }

      websocketService.teacherJoinSession(sessionId);
      // Adiciona uma pequena espera para garantir que a entrada na sala da sessão seja processada antes de mudar o slide
      await new Promise((resolve) => setTimeout(resolve, 500));

      await changeSlide(firstSlideId);

      setIsPresentationMode(true);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erro desconhecido";
      setStartError(`Erro ao iniciar sessão: ${errorMessage}`);
      console.error("[SESSION] Erro ao iniciar:", error);
    } finally {
      setIsLoadingOperation(false);
    }
  }, [
    presentationId,
    session?.id,
    activeSession,
    isSessionActive,
    startSession,
    endSession,
    changeSlide,
    getFirstSlideId,
    loadSessionById,
    checkActiveSession,
  ]);

  const loadSessionStats = useCallback(async (sessionId: string) => {
    if (!presentation?.slides) return;

    for (const slide of presentation.slides) {
      try {
        await api.get(`/sessions/${sessionId}/slides/${slide.id}/stats`);
      } catch (error) {
        console.error(error);
      }
    }
  }, [presentation?.slides]);

  const handleContinueExistingSession = useCallback(async () => {
    if (!activeSession) return;

    setStartError(null);
    setIsLoadingOperation(true);

    try {
      const loadedSession = await loadSessionById(activeSession.id);

      if (!loadedSession) {
        throw new Error("Falha ao carregar sessão");
      }

      if (!websocketService.isConnected()) {
        await websocketService.connect();
      }

      websocketService.teacherJoinSession(activeSession.id);

      await new Promise((resolve) => setTimeout(resolve, 1000));

      await loadSessionStats(activeSession.id);

      const targetSlideId = loadedSession.currentSlideId || getFirstSlideId();

      if (targetSlideId) {
        await changeSlide(targetSlideId);
      }

      setIsPresentationMode(true);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erro desconhecido";
      setStartError(`Erro ao carregar sessão: ${errorMessage}`);
      console.error("[SESSION] Erro ao continuar:", error);
    } finally {
      setIsLoadingOperation(false);
    }
  }, [activeSession, loadSessionById, getFirstSlideId, changeSlide, loadSessionStats]);

  const handleEndSession = async () => {
    try {
      await endSession();
      setIsPresentationMode(false);
      await checkActiveSession();
    } catch (err) {
      console.error("Erro ao encerrar sessão:", err);
    }
  };

  const handlePreviousSlide = async () => {
    if (!canGoPrevious || !isSessionActive) return;
    const prevSlideIndex = currentSlideIndex - 1;
    const prevSlide = presentation?.slides?.[prevSlideIndex];
    if (prevSlide) {
      await changeSlide(prevSlide.id);
    }
  };

  const handleNextSlide = async () => {
    if (!canGoNext || !isSessionActive) return;
    const nextSlideIndex = currentSlideIndex + 1;
    const nextSlide = presentation?.slides?.[nextSlideIndex];
    if (nextSlide) {
      await changeSlide(nextSlide.id);
    }
  };

  const handleCopyCode = () => {
    if (activeSession?.code) {
      navigator.clipboard.writeText(activeSession.code);
    }
  };

  const handleShareSession = async () => {
    if (!activeSession?.code) return;
    const url = `${window.location.origin}/pin/${activeSession.code}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Participe: ${presentation?.title || "Apresentação"}`,
          text: `Junte-se à minha apresentação interativa! Código: ${activeSession.code}`,
          url: url,
        });
      } catch (err: any) {
        console.error(err);
        await navigator.clipboard.writeText(url);
      }
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  const shouldShowFullScreen = useMemo(() => {
    return isPresentationMode && currentSlide && isSessionActive;
  }, [isPresentationMode, currentSlide, isSessionActive]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const timeSinceLastActivity = () => {
    if (!activeSession?.lastActivityAt) return "";
    const last = new Date(activeSession.lastActivityAt);
    const now = new Date();
    const diffMs = now.getTime() - last.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "agora mesmo";
    if (diffMins === 1) return "há 1 minuto";
    if (diffMins < 60) return `há ${diffMins} minutos`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours === 1) return "há 1 hora";
    if (diffHours < 24) return `há ${diffHours} horas`;

    const diffDays = Math.floor(diffHours / 24);
    return `há ${diffDays} dia(s)`;
  };

  const activeParticipantsCount = connectedParticipantsData?.connectedParticipants || stats.activeParticipants || 0;

  const isLoading = isLoadingOperation || isStartingSession || isLoadingActiveSession || isLoadingSessionDataFromHook || isLoadingFullSession;

  if (shouldShowFullScreen && session) {
    return (
      <FullScreenPresentation
        key={`presentation-${session.id}-${session.currentSlideId || currentSlideId}`}
        slide={currentSlide}
        session={{ ...session, code: activeSession?.code || session.code }}
        isSessionActive={isSessionActive}
        activeParticipants={activeParticipantsCount}
        totalResponses={sessionTotalUniqueParticipants}
        currentSlideIndex={currentSlideIndex}
        totalSlides={totalSlides}
        currentSlideResponses={currentSlideUniqueParticipants}
        canGoNext={canGoNext}
        canGoPrevious={canGoPrevious}
        onStartSession={() => { }}
        onEndSession={handleEndSession}
        onPreviousSlide={handlePreviousSlide}
        onNextSlide={handleNextSlide}
        onCopyCode={handleCopyCode}
        onShareSession={handleShareSession}
        isChangingSlide={isChangingSlide}
        isEndingSession={isEndingSession}
        connectedParticipantsData={connectedParticipantsData}
        pinCode={activeSession?.code}
      />
    );
  }

  const getParticipantsText = (activeSessionData: ActiveSessionType) => {
    const count =
      activeSessionData._count?.participants ??
      activeSessionData.participants?.length ??
      0;

    if (count === 0) {
      return "Ainda não há participantes nesta sessão";
    }

    return `Esta sessão já contou com ${count} ${count === 1 ? "participante" : "participantes"
      }`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 overflow-hidden relative flex items-center justify-center p-4">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-white rounded-full opacity-20"
          initial={{
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
          }}
          animate={{
            y: [null, -40, 40, -40],
            x: [null, 40, -40, 40],
          }}
          transition={{
            duration: 5 + Math.random() * 3,
            repeat: Infinity,
            ease: "easeInOut",
            delay: Math.random() * 2,
          }}
        />
      ))}

      <motion.div
        className="absolute top-20 left-10 w-32 h-32 bg-amber-400 rounded-full opacity-10 blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          x: [0, 30, 0],
          y: [0, -30, 0],
        }}
        transition={{ duration: 8, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-20 right-10 w-40 h-40 bg-pink-400 rounded-full opacity-10 blur-3xl"
        animate={{
          scale: [1, 1.3, 1],
          x: [0, -40, 0],
          y: [0, 40, 0],
        }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-lg"
      >
        {startError ? (
          <div className="bg-white/10 backdrop-blur-lg border-2 border-red-500/30 rounded-2xl p-8 text-center">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            >
              <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
            </motion.div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Erro ao Iniciar
            </h2>
            <p className="text-red-300 mb-6">{startError}</p>
            <Button
              onClick={() => window.location.reload()}
              className="w-full bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600"
            >
              Tentar Novamente
            </Button>
          </div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-1"
            >
              <Button
                variant="ghost"
                onClick={() => navigate(-1)}
                className="text-white/80 hover:text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </motion.div>
            <div className="bg-white/10 backdrop-blur-lg border-2 border-white/20 rounded-2xl p-8 text-center">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="mb-6"
              >
                <Presentation className="w-20 h-20 text-amber-400 mx-auto" />
              </motion.div>

              <h1 className="text-3xl font-bold text-white mb-2">
                {presentation?.title || "Preparando apresentação"}
              </h1>

              <p className="text-purple-200 mb-6">
                {isLoading && (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isLoadingActiveSession
                      ? "Verificando sessões..."
                      : isLoadingSessionDataFromHook
                        ? "Carregando dados da sessão..."
                        : "Iniciando sessão..."}
                  </span>
                )}
              </p>

              {!isLoading && (
                <div className="space-y-4">
                  {!activeSession && (
                    <p className="text-gray-100 mb-5">
                      Vamos dar início à sua apresentação?
                    </p>
                  )}
                  {activeSession ? (
                    <>
                      <p className="text-gray-100 mb-7">
                        Já existe uma sessão ativa para esta apresentação. O
                        que você deseja fazer?
                      </p>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={handleContinueExistingSession}
                            className="w-full py-6 text-lg bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white border-0 shadow-lg transition-all transform hover:scale-105"
                            size="lg"
                          >
                            <RefreshCw className="mr-2 h-5 w-5" />
                            Continuar Sessão Atual
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Retoma a sessão atual com todos os dados</p>
                        </TooltipContent>
                      </Tooltip>

                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-medium text-purple-200">
                            Sessão Ativa
                          </span>
                          <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                            ATIVA
                          </span>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-purple-300">
                              Código:
                            </span>
                            <span className="font-mono bg-white/10 px-3 py-1 rounded-md text-base font-bold text-amber-400">
                              {activeSession.code}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs ">
                            <div className="flex items-center justify-start gap-1 text-purple-300">
                              <Calendar className="h-3 w-3" />
                              <span>
                                Início: {formatDate(activeSession.createdAt)}
                              </span>
                            </div>
                            <div className="flex items-center justify-end text-start gap-1 text-purple-300">
                              <Clock className="h-3 w-3" />
                              <span>
                                Última atividade: {timeSinceLastActivity()}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 mt-2 text-purple-300 col-span-2 justify-center">
                              <Users className="h-3 w-3" />
                              <span>
                                {getParticipantsText(activeSession)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={handleStartNewSession}
                            className="w-full py-6  my-7 text-lg bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white border-0 shadow-lg transition-all transform hover:scale-105"
                            size="lg"
                          >
                            <Play className="mr-2 h-5 w-5" />
                            Nova Sessão
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>A sessão atual será arquivada automaticamente</p>
                        </TooltipContent>
                      </Tooltip>

                      <div className="mt-2">
                        <p className="text-xs text-purple-100 items-center flex text-start gap-2 border-1 border-purple-100 p-4 rounded-md shadow-md">
                          <AlertCircle className="h-4 w-4" />
                          Ao iniciar uma nova sessão, a sessão atual será
                          arquivada com todos os dados
                        </p>
                      </div>
                    </>
                  ) : (
                    <Button
                      onClick={handleStartNewSession}
                      className="w-full py-6 text-lg bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white border-0 shadow-lg transition-all transform hover:scale-105"
                      size="lg"
                    >
                      <Play className="mr-2 h-5 w-5" />
                      Iniciar Sessão
                    </Button>
                  )}

                  <motion.div
                    className="flex items-center justify-center gap-2 text-purple-300 text-sm"
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <span>
                      Seu público pode participar através do código informado!
                    </span>
                  </motion.div>
                </div>
              )}
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};