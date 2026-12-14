/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useCallback, useMemo } from "react";
import {
  convertToSlideStats,
  countFlashcardUniqueParticipants,
  isFlashcardStats,
  isMultipleChoiceStats,
  isOpenEndedStats,
  isQuizStats,
  isRankingStats,
  isScaleStats,
  isWordCloudStats,
  type FlashcardStats,
  type MultipleChoiceStats,
  type OpenEndedStats,
  type ParticipantResponse,
  type QuizStats,
  type RankingStats,
  type ScaleStats,
  type SessionStats,
  type SlideStats,
  type WordCloudStats,
} from "../../types/session";
import type { QuizSubmission } from "../../types/quiz";
import { ConnectedParticipantsData, websocketService } from "../../services/websocketService";
import type { SessionData } from "react-router-dom";
import { SlideType } from "../../types/slides";

interface SessionState {
  session: SessionData | null;
  connectedParticipantsData: ConnectedParticipantsData | null;
  isSessionActive: boolean;
  currentSlideId: string | null;
  stats: SessionStats;
  slideStats: Record<string, SlideStats>;
  allResponses: ParticipantResponse[];
  isLoadingSessionData: boolean;
  sessionDataError: string | null;
}

const initialSessionState: SessionState = {
  session: null,
  isSessionActive: false,
  currentSlideId: null,
  stats: {
    totalParticipants: 0,
    totalResponses: 0,
    activeParticipants: 0,
    lastActivity: null,
  },
  slideStats: {},
  allResponses: [],
  isLoadingSessionData: false,
  sessionDataError: null,
  connectedParticipantsData: null,
};

export const useSessionState = () => {
  const [state, setState] = useState<SessionState>(initialSessionState);

  const [quizQuestions, setQuizQuestions] = useState<
    Record<string, QuizSubmission[]>
  >({});

  const processStatsUpdate = useCallback((slideId: string, statsData: any, eventType?: string) => {
    const processedData = {
      ...statsData,
      slideId: slideId,
      slideType: statsData.slideType || eventType || statsData.type || "UNKNOWN",
      totalResponses: statsData.totalResponses || 0,
    };

    if (processedData.slideType === "RANKING" && !processedData.rankings) {
      processedData.rankings = statsData.rankings || [];
    }

    if (processedData.slideType === "FLASHCARD" && !processedData.flashcards) {
      processedData.flashcards = statsData.flashcards || [];
    }

    setState((prev) => {
      const newStats = convertToSlideStats(
        slideId,
        processedData.slideType,
        processedData,
        statsData.sessionId ?? prev.session?.id,
      );

      const existingStats = prev.slideStats[slideId];

      const mergedStats = { ...existingStats, ...newStats };

      if (
        (newStats.slideType === "WORD_CLOUD" || newStats.slideType === "OPEN_ENDED") &&
        existingStats?.submissions
      ) {
        const existingSubmissions = new Set(existingStats.submissions.map((s: any) => s.id));
        mergedStats.submissions = [...existingStats.submissions, ...newStats.submissions.filter((s: any) => !existingSubmissions.has(s.id))];
        if (newStats.totalResponses > (existingStats.totalResponses || 0)) {
          mergedStats.totalResponses = newStats.totalResponses;
        }
      }

      const updatedTotalResponses = Object.values({
        ...prev.slideStats,
        [slideId]: mergedStats,
      }).reduce((total: number, stats: SlideStats) => {
        if (stats.slideType === "FLASHCARD") {
          return total + countFlashcardUniqueParticipants(stats);
        }
        return total + (stats.totalResponses || 0);
      }, 0);

      return {
        ...prev,
        slideStats: {
          ...prev.slideStats,
          [slideId]: mergedStats,
        },
        stats: {
          ...prev.stats,
          totalResponses: updatedTotalResponses,
          lastActivity: new Date().toISOString(),
        },
      };
    });
  }, []);

  const processConnectedParticipantsUpdate = useCallback((data: ConnectedParticipantsData) => {
    setState((prev) => ({
      ...prev,
      connectedParticipantsData: data,
      stats: {
        ...prev.stats,
        activeParticipants: data.connectedParticipants, 
      },
    }));
  }, []);

  const processNewResponse = useCallback((data: any) => {
    setState((prev) => {
      const response: ParticipantResponse = {
        id: data.responseId ||
          `resp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        sessionId: data.sessionId ?? prev.session?.id ?? "",
        participantName: data.participantName || "Participante",
        participantId: data.participantId,
        slideId: data.slideId,
        response: data.response,
        timestamp: data.timestamp || new Date().toISOString(),
        type: data.type || "new_student_response",
        isAnonymous: false
      };

      const newAllResponses = [response, ...prev.allResponses];

      const updatedSlideStats = { ...prev.slideStats };
      const currentStats = updatedSlideStats[data.slideId];

      if (currentStats) {
        updatedSlideStats[data.slideId] = {
          ...currentStats,
          totalResponses: (currentStats.totalResponses || 0) + 1,
        };

        if (data.type === SlideType.MULTIPLE_CHOICE) {
          if (
            data.response?.optionId &&
            Array.isArray(data.response.optionId)
          ) {
            const currentOptions = (currentStats as SlideStats).options || [];
            const updatedOptions = [...currentOptions];

            data.response.optionId.forEach((optionId: string) => {
              const optionIndex = updatedOptions.findIndex(
                (opt: any) => opt.id === optionId,
              );
              if (optionIndex !== -1) {
                updatedOptions[optionIndex] = {
                  ...updatedOptions[optionIndex],
                  votes: (updatedOptions[optionIndex].votes || 0) + 1,
                };
              } else {
                updatedOptions.push({
                  id: optionId,
                  text: `Opção ${optionId}`,
                  votes: 1,
                  color: "#cccccc",
                });
              }
            });

            updatedSlideStats[data.slideId] = {
              ...updatedSlideStats[data.slideId],
              options: updatedOptions,
            };
          }
        }

        if (
          data.type === SlideType.OPEN_ENDED ||
          data.type === SlideType.WORD_CLOUD
        ) {
          const text = data.response?.text || data.response;

          if (text) {
            const currentSubmissions =
              (currentStats as any)?.openEndedSubmissions || [];

            const newSubmission = {
              id: response.id,
              text: typeof text === "string" ? text : JSON.stringify(text),
              participantId: data.participantId,
              participantName: data.participantName || "Participante",
              createdAt: response.timestamp,
            };

            updatedSlideStats[data.slideId] = {
              ...updatedSlideStats[data.slideId],
              openEndedSubmissions: [newSubmission, ...currentSubmissions],
              slideType: data.type,
            };
          }
        }
      }

      return {
        ...prev,
        allResponses: newAllResponses,
        slideStats: updatedSlideStats,
        stats: {
          ...prev.stats,
          totalResponses: prev.stats.totalResponses + 1,
          lastActivity: new Date().toISOString(),
        },
      };
    });
  }, []);

  const processSessionJoined = useCallback((data: any) => {
    const initialSlideStats: Record<string, SlideStats> = {};
    if (data.session?.presentation?.slides) {
      data.session.presentation.slides.forEach((slide: any) => {
        if (slide.responses || slide.submissions) {
          initialSlideStats[slide.id] = convertToSlideStats(
            slide.id,
            slide.type || "UNKNOWN",
            {
              totalResponses:
                (slide.responses?.length || 0) +
                (slide.submissions?.length || 0),
              slideType: slide.type,
              ...(slide.type === SlideType.MULTIPLE_CHOICE ||
              slide.type === SlideType.QUIZ
                ? { options: slide.options || [] }
                : {}),
              ...(slide.type === SlideType.WORD_CLOUD ||
              slide.type === SlideType.OPEN_ENDED
                ? { submissions: slide.submissions || [] }
                : {}),
              ...(slide.type === SlideType.RANKING
                ? { rankings: slide.rankings || [] }
                : {}),
              ...(slide.type === SlideType.FLASHCARD
                ? { flashcards: slide.flashcards || [] }
                : {}),
            },
            data.session?.id,
          );
        }
      });
    }

    setQuizQuestions({});
    setState({
      session: data.session,
      isSessionActive: true,
      currentSlideId: data.session?.currentSlideId || null,
      stats: {
        totalParticipants: data.totalParticipants || 0,
        totalResponses: data.sessionStats?.totalResponses || 0,
        activeParticipants:
          data.sessionStats?.activeParticipants || data.totalParticipants || 0,
        lastActivity:
          data.sessionStats?.lastActivity || new Date().toISOString(),
      },
      slideStats: initialSlideStats,
      allResponses:
        data.session?.responses && Array.isArray(data.session.responses)
          ? data.session.responses.map((resp: SessionData) => ({
              id: resp.id || `resp-${Math.random()}`,
              participantName: resp.participantName || "Participante",
              participantId: resp.participantId,
              slideId: resp.slideId,
              response: resp.response,
              timestamp: resp.timestamp || new Date().toISOString(),
              type: resp.type || "response",
            }))
          : [],
      isLoadingSessionData: false,
      sessionDataError: null,
      connectedParticipantsData: null,
    });
  }, []);

  const processSlideChanged = useCallback(
    (data: { sessionId: string; slideId: string; slide?: any }) => {
      setState((prev) => ({
        ...prev,
        currentSlideId: data.slideId,
        session: prev.session
          ? { ...prev.session, currentSlideId: data.slideId }
          : prev.session,
      }));
    },
    [],
  );

  const getSlideStats = useCallback(
    (slideId: string): SlideStats | null => {
      return state.slideStats[slideId] || null;
    },
    [state.slideStats],
  );

  const getRecentResponsesForSlide = useCallback(
    (slideId: string, limit = 10): ParticipantResponse[] => {
      return state.allResponses
        .filter((response) => response.slideId === slideId)
        .slice(0, limit);
    },
    [state.allResponses],
  );

  const getAllResponsesForSlide = useCallback(
    (slideId: string): ParticipantResponse[] => {
      return state.allResponses.filter(
        (response) => response.slideId === slideId,
      );
    },
    [state.allResponses],
  );

  const getLastResponseForSlide = useCallback(
    (slideId: string): ParticipantResponse | null => {
      const slideResponses = state.allResponses.filter(
        (response) => response.slideId === slideId,
      );

      if (slideResponses.length === 0) return null;

      return slideResponses.sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )[0];
    },
    [state.allResponses],
  );

  const getResponseCountForSlide = useCallback(
    (slideId: string): number => {
      const uniqueParticipants = new Set<string>();

      const slideResponses = state.allResponses.filter(
        (resp) => resp.slideId === slideId,
      );

      slideResponses.forEach((response) => {
        if (response.participantId) {
          uniqueParticipants.add(response.participantId);
        }
      });

      return uniqueParticipants.size;
    },
    [state.allResponses],
  );

  const resetSlideStats = useCallback((slideId: string): void => {
    setState((prev) => {
      const newSlideStats = { ...prev.slideStats };
      delete newSlideStats[slideId];

      return {
        ...prev,
        slideStats: newSlideStats,
        allResponses: prev.allResponses.filter(
          (resp) => resp.slideId !== slideId,
        ),
      };
    });
  }, []);

  const checkStatsConsistency = useCallback((slideId: string, newStats: SlideStats) => {
  const currentStats = state.slideStats[slideId];
  
  if (!currentStats) {
    return true;
  }
  
  const currentResponseCount = currentStats.totalResponses || 0;
  const newResponseCount = newStats.totalResponses || 0;
  
  if (newResponseCount > currentResponseCount) {
    return true;
  }
  
  return false;
}, [state.slideStats]);

  const resetSessionState = useCallback((): void => {
    setState(initialSessionState);
    setQuizQuestions({});  
  }, []);

  const getMultipleChoiceStats = useCallback(
    (slideId: string): MultipleChoiceStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isMultipleChoiceStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const getWordCloudStats = useCallback(
    (slideId: string): WordCloudStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isWordCloudStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const getOpenEndedStats = useCallback(
    (slideId: string): OpenEndedStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isOpenEndedStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const getScaleStats = useCallback(
    (slideId: string): ScaleStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isScaleStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const getRankingStats = useCallback(
    (slideId: string): RankingStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isRankingStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const getQuizStats = useCallback(
    (slideId: string): QuizStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isQuizStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const getFlashcardStats = useCallback(
    (slideId: string): FlashcardStats | null => {
      const stats = state.slideStats[slideId];
      if (!stats || !isFlashcardStats(stats)) {
        return null;
      }
      return stats;
    },
    [state.slideStats],
  );

  const markQuestionAnswered = useCallback(
    (slideId: string, questionId: string) => {
      const sessionId = state.session?.id;

      if (!sessionId) {
        console.error(
          "Não é possível marcar questão como respondida: id da sessão não disponível",
        );
        return;
      }

      setQuizQuestions((prev) => {
        const updatedQuestions =
          prev[slideId]?.map((q) =>
            q.id === questionId
              ? {
                  ...q,
                  isAnswered: true,
                  answeredAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : q,
          ) || [];

        return {
          ...prev,
          [slideId]: updatedQuestions,
        };
      });

      if (!websocketService.isConnected()) {
        console.warn("WebSocket não conectado, tentando conectar...");
        websocketService
          .connect()
          .then(() => {
            websocketService.markQuizAnswered({
              sessionId,
              slideId,
              questionId,
            });
          })
          .catch((error) => {
            console.error("Erro ao conectar WebSocket:", error);
          });
      } else {
        websocketService.markQuizAnswered({
          sessionId,
          slideId,
          questionId,
        });
      }
    },
    [state.session?.id],
  );

  const addQuizQuestion = useCallback(
    (slideId: string, question: QuizSubmission) => {
      setQuizQuestions((prev) => ({
        ...prev,
        [slideId]: [question, ...(prev[slideId] || [])],
      }));
    },
    [],
  );

  const getQuizQuestions = useCallback(
    (slideId: string) => {
      return quizQuestions[slideId] || [];
    },
    [quizQuestions],
  );

  const currentSlideStats = useMemo(() => {
    if (!state.currentSlideId) return null;

    const stats = getSlideStats(state.currentSlideId);
    if (stats) return stats;

    return convertToSlideStats(
      state.currentSlideId,
      "UNKNOWN",
      {
        totalResponses: getResponseCountForSlide(state.currentSlideId),
        slideType: "UNKNOWN",
      },
      state.session?.id,
    );
  }, [
    state.currentSlideId,
    getSlideStats,
    getResponseCountForSlide,
    state.session?.id,
  ]);

  const actions = useMemo(
    () => ({
      setSession: (session: SessionData | null) => {
        setState((prev) => ({ ...prev, session }));
      },
      setIsSessionActive: (isActive: boolean) => {
        setState((prev) => ({ ...prev, isSessionActive: isActive }));
      },
      setCurrentSlideId: (slideId: string | null) => {
        setState((prev) => ({ ...prev, currentSlideId: slideId }));
      },
      setStats: (stats: SessionStats) => {
        setState((prev) => ({ ...prev, stats }));
      },
      setAllResponses: (responses: ParticipantResponse[]) => {
        setState((prev) => ({ ...prev, allResponses: responses }));
      },
      setIsLoadingSessionData: (isLoading: boolean) =>
        setState((prev) => ({ ...prev, isLoadingSessionData: isLoading })),
      setSessionDataError: (error: string | null) =>
        setState((prev) => ({ ...prev, sessionDataError: error })),

      processStatsUpdate,
      processNewResponse,
      processSessionJoined,
      processSlideChanged,

      // Métodos de consulta
      getSlideStats,
      getRecentResponsesForSlide,
      getAllResponsesForSlide,
      getLastResponseForSlide,
      getResponseCountForSlide,
      resetSlideStats,
      resetSessionState,

      // Métodos específicos por tipo
      getMultipleChoiceStats,
      getWordCloudStats,
      getOpenEndedStats,
      getScaleStats,
      getRankingStats,
      getQuizStats,
      getFlashcardStats,

      markQuestionAnswered,
      addQuizQuestion,
      getQuizQuestions,
      processConnectedParticipantsUpdate,
      checkStatsConsistency
    }),
    [
      processStatsUpdate,
      processNewResponse,
      processSessionJoined,
      getSlideStats,
      getRecentResponsesForSlide,
      getAllResponsesForSlide,
      getLastResponseForSlide,
      getResponseCountForSlide,
      resetSlideStats,
      getMultipleChoiceStats,
      getWordCloudStats,
      getOpenEndedStats,
      getScaleStats,
      getRankingStats,
      getQuizStats,
      getFlashcardStats,
      markQuestionAnswered,
      addQuizQuestion,
      getQuizQuestions,
      processConnectedParticipantsUpdate,
    ],
  );

  return {
    state: {
      ...state,
      currentSlideStats,
    },
    actions,
  };
};
