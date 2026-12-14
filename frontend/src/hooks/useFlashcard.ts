/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { FlashcardSlide } from "../types/slides";
import { useSession } from "../contexts/session/useSession";
import { websocketService } from "../services/websocketService";
import type { ParticipantResponse } from "../types/session";

export type ComprehensionLevel = "REVIEW" | "REVIEW_BETTER" | "MASTERED";

interface FlashcardResponse {
  cardId: string;
  comprehensionLevel: ComprehensionLevel;
  responseTime?: number;
}

export interface BackendFlashcardStats {
  id: string;
  flashcardId: string;
  front: string;
  back: string;
  position: number;
  stats: {
    totalViews: number;
    reviewCount: number;
    reviewBetterCount: number;
    masteredCount: number;
    accuracy: number;
    lastViewed?: string;
    lastComprehensionLevel?: ComprehensionLevel;
    averageResponseTime?: number;
  };
}

export interface BackendFlashcardAggregatedStats {
  slideId: string;
  slideType: "FLASHCARD";
  totalCards: number;
  cardsWithStats: number;
  totalViews: number;
  totalReview: number;
  totalReviewBetter: number;
  totalMastered: number;
  overallMasteryRate: number;
  overallAccuracy: number;
  lastUpdate: string;
  flashcards: BackendFlashcardStats[];
  insights: {
    needReview: Array<{ id: string; front: string; lastLevel: ComprehensionLevel; views: number }>;
    inProgress: Array<{ id: string; front: string; progress: number; views: number }>;
    mastered: Array<{ id: string; front: string; masteryRate: number; views: number }>;
    cardsStudied: number;
    completionRate: number;
    averageConfidence: number;
  };
}

interface SlideStatsData {
  slideType?: string;
  flashcardStats?: any[];
  flashcards?: any[];
  cardsWithStats?: number;
  totalViews?: number;
  totalReview?: number;
  totalReviewBetter?: number;
  totalMastered?: number;
  overallMasteryRate?: number;
  overallAccuracy?: number;
  lastUpdate?: string;
  insights?: any;
  responses?: ParticipantResponse[];
}

interface UseFlashcardProps {
  slide: FlashcardSlide;
  isParticipant?: boolean;
  participantId?: string | null;
  sessionId?: string | null;
  onResponse?: (response: FlashcardResponse) => Promise<void> | void;
}

export const useFlashcard = ({
  slide,
  isParticipant = false,
  participantId: propParticipantId,
  sessionId: propSessionId,
  onResponse,
}: UseFlashcardProps) => {
  const {
    getSlideStats,
    getRecentResponsesForSlide,
    currentSlideId,
    getResponseCountForSlide,
    getAllResponsesForSlide,
    session,
    slideStats,
  } = useSession();

  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastResponse, setLastResponse] = useState<FlashcardResponse | null>(null);
  const [responseStartTime, setResponseStartTime] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasVotedForCurrentCard, setHasVotedForCurrentCard] = useState(false);

  // Refs para controle de estado de inicialização
  const initializedRef = useRef(false);
  const slideIdRef = useRef(slide.id);

  const [showSuccess, setShowSuccess] = useState(false);

  const effectiveSessionId = propSessionId || session?.id || localStorage.getItem("sessionId") || undefined;
  const effectiveParticipantId = propParticipantId || localStorage.getItem("participantId") || undefined;
  const participantName = localStorage.getItem("participantName") || "Participante";

  const slideStatsForSlide = useMemo((): SlideStatsData | null => {
    if (slideStats && slideStats[slide.id]) {
      return slideStats[slide.id] as SlideStatsData;
    }
    return getSlideStats?.(slide.id) as SlideStatsData | null;
  }, [slide.id, slideStats, getSlideStats]);

  const recentResponses = getRecentResponsesForSlide(slide.id);
  const allResponses = useMemo(
    () => getAllResponsesForSlide?.(slide.id) || [],
    [getAllResponsesForSlide, slide.id],
  );
  const responseCount = getResponseCountForSlide?.(slide.id) || 0;

  const currentCard = useMemo(
    () => slide.flashcards[currentCardIndex] || null,
    [slide.flashcards, currentCardIndex],
  );

  const backendFlashcardStats = useMemo((): BackendFlashcardAggregatedStats | null => {
    if (!slideStatsForSlide) return null;

    const stats = slideStatsForSlide;

    if (stats.slideType !== "FLASHCARD") return null;

    const flashcards = stats.flashcardStats || stats.flashcards;
    
    if (!flashcards || !Array.isArray(flashcards) || flashcards.length === 0) {
      return null;
    }

    return {
      slideId: slide.id,
      slideType: "FLASHCARD",
      totalCards: slide.flashcards.length,
      cardsWithStats: stats.cardsWithStats || 
        flashcards.filter((c: any) => (c.totalViews || c.stats?.totalViews) > 0).length || 0,
      totalViews: stats.totalViews || 
        flashcards.reduce((sum: number, c: any) => sum + (c.totalViews || c.stats?.totalViews || 0), 0),
      totalReview: stats.totalReview || 
        flashcards.reduce((sum: number, c: any) => sum + (c.reviewCount || c.stats?.reviewCount || 0), 0),
      totalReviewBetter: stats.totalReviewBetter || 
        flashcards.reduce((sum: number, c: any) => sum + (c.reviewBetterCount || c.stats?.reviewBetterCount || 0), 0),
      totalMastered: stats.totalMastered || 
        flashcards.reduce((sum: number, c: any) => sum + (c.masteredCount || c.stats?.masteredCount || 0), 0),
      overallMasteryRate: stats.overallMasteryRate || 0,
      overallAccuracy: stats.overallAccuracy || 0,
      lastUpdate: stats.lastUpdate || new Date().toISOString(),
      flashcards: flashcards.map((card: any) => {
        const cardId = card.flashcardId || card.id;
        const cardStats = card.stats || card;
        
        const totalViews = cardStats.totalViews || 0;
        const reviewCount = cardStats.reviewCount || 0;
        const reviewBetterCount = cardStats.reviewBetterCount || 0;
        const masteredCount = cardStats.masteredCount || 0;
        
        const totalResponses = reviewCount + reviewBetterCount + masteredCount;
        const accuracy = cardStats.accuracy || (totalResponses > 0 ? Math.round((masteredCount / totalResponses) * 100) : 0);
        
        return {
          id: cardId,
          flashcardId: cardId,
          front: card.front || "",
          back: card.back || "",
          position: card.position || 0,
          stats: {
            totalViews,
            reviewCount,
            reviewBetterCount,
            masteredCount,
            accuracy,
            lastViewed: cardStats.lastViewed || null,
            lastComprehensionLevel: cardStats.lastComprehensionLevel || null,
            averageResponseTime: cardStats.averageResponseTime || null,
          }
        };
      }),
      insights: stats.insights || {
        needReview: [],
        inProgress: [],
        mastered: [],
        cardsStudied: 0,
        completionRate: 0,
        averageConfidence: 0,
      }
    };
  }, [slideStatsForSlide, slide.id, slide.flashcards.length]);

  const extractFlashcardFromResponse = useCallback(
    (response: ParticipantResponse): FlashcardResponse | null => {
      if (response.type !== "FLASHCARD") return null;
      
      // @ts-expect-error - TODO: Fix type definitions for flashcard responses
      if (response.response?.cardId && response.response?.comprehensionLevel) {
        return {
          // @ts-expect-error - TODO: Fix type definitions for flashcard responses
          cardId: response.response.cardId,
          // @ts-expect-error - TODO: Fix type definitions for flashcard responses
          comprehensionLevel: response.response.comprehensionLevel,
          // @ts-expect-error - TODO: Fix type definitions for flashcard responses
          responseTime: response.response.responseTime,
        };
      }
      return null;
    },
    [],
  );

  const localFlashcardStats = useMemo((): BackendFlashcardAggregatedStats | null => {
    if (!isParticipant && !backendFlashcardStats) {
      const latestResponseByParticipantAndCard = new Map<string, {
        participantId: string;
        cardId: string;
        comprehensionLevel: ComprehensionLevel;
        timestamp: Date;
      }>();
  
      const processResponse = (
        participantId: string,
        response: FlashcardResponse,
        timestamp: Date
      ) => {
        const key = `${participantId}:${response.cardId}`;
        const existing = latestResponseByParticipantAndCard.get(key);
        
        if (!existing || timestamp > existing.timestamp) {
          latestResponseByParticipantAndCard.set(key, {
            participantId,
            cardId: response.cardId,
            comprehensionLevel: response.comprehensionLevel,
            timestamp,
          });
        }
      };
  
      if (slideStatsForSlide?.responses && Array.isArray(slideStatsForSlide.responses)) {
        (slideStatsForSlide.responses as ParticipantResponse[]).forEach((response) => {
          const flashcardResponse = extractFlashcardFromResponse(response);
          if (flashcardResponse) {
            processResponse(
              response.participantId || `unknown-${Date.now()}`,
              flashcardResponse,
              new Date(response.timestamp || Date.now())
            );
          }
        });
      }
  
      allResponses.forEach((response: ParticipantResponse) => {
        if (response.slideId === slide.id) {
          const flashcardResponse = extractFlashcardFromResponse(response);
          if (flashcardResponse) {
            processResponse(
              response.participantId,
              flashcardResponse,
              new Date(response.timestamp || Date.now())
            );
          }
        }
      });
  
      const cardStatsMap = new Map<
        string,
        {
          totalViews: number;           // Número de participantes que interagiram
          reviewCount: number;          // Participantes que escolheram REVIEW
          reviewBetterCount: number;    // Participantes que escolheram REVIEW_BETTER
          masteredCount: number;        // Participantes que escolheram MASTERED
          lastComprehensionLevel?: ComprehensionLevel;
          lastViewed?: string;
        }
      >();
  
      slide.flashcards.forEach((card) => {
        cardStatsMap.set(card.id, {
          totalViews: 0,
          reviewCount: 0,
          reviewBetterCount: 0,
          masteredCount: 0,
        });
      });
  
      for (const { cardId, comprehensionLevel, timestamp } of latestResponseByParticipantAndCard.values()) {
        const stats = cardStatsMap.get(cardId);
        if (stats) {
          stats.totalViews += 1;
          
          switch (comprehensionLevel) {
            case "REVIEW":
              stats.reviewCount += 1;
              stats.lastComprehensionLevel = "REVIEW";
              break;
            case "REVIEW_BETTER":
              stats.reviewBetterCount += 1;
              stats.lastComprehensionLevel = "REVIEW_BETTER";
              break;
            case "MASTERED":
              stats.masteredCount += 1;
              stats.lastComprehensionLevel = "MASTERED";
              break;
          }
          
          if (!stats.lastViewed || timestamp > new Date(stats.lastViewed)) {
            stats.lastViewed = timestamp.toISOString();
          }
        }
      }
  
      let totalViews = 0;
      let totalReview = 0;
      let totalReviewBetter = 0;
      let totalMastered = 0;
      let cardsWithStats = 0;
  
      const flashcards: BackendFlashcardStats[] = slide.flashcards.map((card) => {
        const stats = cardStatsMap.get(card.id) || {
          totalViews: 0,
          reviewCount: 0,
          reviewBetterCount: 0,
          masteredCount: 0,
        };
  
        if (stats.totalViews > 0) {
          totalViews += stats.totalViews;
          totalReview += stats.reviewCount;
          totalReviewBetter += stats.reviewBetterCount;
          totalMastered += stats.masteredCount;
          cardsWithStats += 1;
        }
  
        const totalResponses = stats.reviewCount + stats.reviewBetterCount + stats.masteredCount;
        const accuracy = totalResponses > 0 
          ? Math.round((stats.masteredCount / totalResponses) * 100) 
          : 0;
  
        return {
          id: card.id,
          flashcardId: card.id,
          front: card.front,
          back: card.back,
          position: typeof card.position === 'number' ? card.position : 0,
          stats: {
            totalViews: stats.totalViews,
            reviewCount: stats.reviewCount,
            reviewBetterCount: stats.reviewBetterCount,
            masteredCount: stats.masteredCount,
            accuracy,
            lastViewed: stats.lastViewed,
            lastComprehensionLevel: stats.lastComprehensionLevel,
          },
        };
      });
  
      // Calcular métricas gerais
      const overallMasteryRate = totalViews > 0 
        ? Math.round((totalMastered / totalViews) * 100) 
        : 0;
      const overallAccuracy = totalViews > 0 
        ? Math.round((totalMastered / totalViews) * 100) 
        : 0;
  
      // Gerar insights
      const needReview = flashcards
        .filter((card) => card.stats.lastComprehensionLevel === "REVIEW")
        .map((card) => ({
          id: card.id,
          front: card.front.substring(0, 50),
          lastLevel: card.stats.lastComprehensionLevel as ComprehensionLevel,
          views: card.stats.totalViews,
        }));
  
      const inProgress = flashcards
        .filter((card) => card.stats.lastComprehensionLevel === "REVIEW_BETTER")
        .map((card) => ({
          id: card.id,
          front: card.front.substring(0, 50),
          progress: card.stats.accuracy,
          views: card.stats.totalViews,
        }));
  
      const mastered = flashcards
        .filter((card) => card.stats.lastComprehensionLevel === "MASTERED")
        .map((card) => ({
          id: card.id,
          front: card.front.substring(0, 50),
          masteryRate: card.stats.accuracy,
          views: card.stats.totalViews,
        }));
  
      const completionRate = slide.flashcards.length > 0
        ? Math.round((cardsWithStats / slide.flashcards.length) * 100)
        : 0;
  
      const averageConfidence = totalViews > 0
        ? Math.round(((totalMastered * 3) + (totalReviewBetter * 2) + (totalReview * 1)) / totalViews)
        : 0;
  
      return {
        slideId: slide.id,
        slideType: "FLASHCARD",
        totalCards: slide.flashcards.length,
        cardsWithStats,
        totalViews,
        totalReview,
        totalReviewBetter,
        totalMastered,
        overallMasteryRate,
        overallAccuracy,
        lastUpdate: new Date().toISOString(),
        flashcards,
        insights: {
          needReview,
          inProgress,
          mastered,
          cardsStudied: cardsWithStats,
          completionRate,
          averageConfidence,
        },
      };
    }
    return null;
  }, [
    slide,
    slideStatsForSlide,
    allResponses,
    isParticipant,
    backendFlashcardStats,
    extractFlashcardFromResponse,
  ]);

  const flashcardStats = backendFlashcardStats || localFlashcardStats;

  const initializeState = useCallback(() => {
    if (!isParticipant) return;

    setCurrentCardIndex(0);
    setIsFlipped(false);
    setShowAnswer(false);
    setIsSubmitting(false);
    setLastResponse(null);
    setResponseStartTime(null);
    setError(null);
    setHasVotedForCurrentCard(false);
    setShowSuccess(false);

    initializedRef.current = true;
    slideIdRef.current = slide.id;
  }, [isParticipant, slide.id]);

  // Efeito para inicializar ou reinicializar o estado quando o slide muda
  useEffect(() => {
    if (isParticipant) {
      const shouldInitialize = !initializedRef.current || slideIdRef.current !== slide.id;
      if (shouldInitialize) {
        initializeState();
      }
    }
  }, [isParticipant, slide.id, initializeState]);

  // Efeito para "desinicializar" quando o slide não está mais ativo
  useEffect(() => {
    if (isParticipant && currentSlideId && currentSlideId !== slide.id) {
      initializedRef.current = false;
    }
  }, [currentSlideId, slide.id, isParticipant]);

  useEffect(() => {
    if (isParticipant && isFlipped && !responseStartTime && !hasVotedForCurrentCard) {
      setResponseStartTime(Date.now());
    }
  }, [isParticipant, isFlipped, responseStartTime, hasVotedForCurrentCard]);

  useEffect(() => {
    if (isParticipant) {
      setResponseStartTime(null);
      setHasVotedForCurrentCard(false);
    }
  }, [currentCardIndex, isParticipant]);

  const goToNextCard = useCallback(() => {
    if (!isParticipant) return;
    setIsFlipped(false);
    setShowAnswer(false);
    setCurrentCardIndex((prev) => (prev + 1) % slide.flashcards.length);
  }, [isParticipant, slide.flashcards.length]);

  const goToPreviousCard = useCallback(() => {
    if (!isParticipant) return;
    setIsFlipped(false);
    setShowAnswer(false);
    setCurrentCardIndex(
      (prev) => (prev - 1 + slide.flashcards.length) % slide.flashcards.length
    );
  }, [isParticipant, slide.flashcards.length]);

  const goToCard = useCallback((index: number) => {
    if (!isParticipant) return;
    if (index >= 0 && index < slide.flashcards.length) {
      setIsFlipped(false);
      setShowAnswer(false);
      setCurrentCardIndex(index);
    }
  }, [isParticipant, slide.flashcards.length]);

  const resetCard = useCallback(() => {
    if (!isParticipant) return;
    setIsFlipped(false);
    setShowAnswer(false);
    setLastResponse(null);
    setHasVotedForCurrentCard(false);
    setError(null);
  }, [isParticipant]);

  const handleResponse = useCallback(async (comprehensionLevel: ComprehensionLevel) => {
    if (!isParticipant) {
      setError("Esta função é apenas para participantes");
      return;
    }

    if (hasVotedForCurrentCard) {
      setError("Você já respondeu a este card");
      return;
    }

    if (!currentCard) {
      setError("Nenhum card selecionado");
      return;
    }

    if (!effectiveSessionId) {
      setError("ID da sessão não encontrado.");
      return;
    }

    if (!effectiveParticipantId) {
      setError("ID do participante não encontrado.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const responseTime = responseStartTime ? Date.now() - responseStartTime : undefined;

      const response: FlashcardResponse = {
        cardId: currentCard.id,
        comprehensionLevel,
        responseTime,
      };

      if (onResponse) {
        await onResponse(response);
      } else {
        websocketService.submitResponse({
          sessionId: effectiveSessionId,
          slideId: slide.id,
          participantId: effectiveParticipantId,
          participantName,
          response: {
            cardId: currentCard.id,
            comprehensionLevel,
            responseTime,
          },
          type: "FLASHCARD",
          responseTime,
        });
      }

      setLastResponse(response);
      setHasVotedForCurrentCard(true);
      setShowSuccess(true);

      setTimeout(() => {
        setShowSuccess(false);
      }, 2000);

    } catch (err) {
      console.error("useFlashcard: Erro ao enviar resposta:", err);
      setError("Erro ao enviar resposta. Por favor, tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isParticipant,
    hasVotedForCurrentCard,
    currentCard,
    effectiveSessionId,
    effectiveParticipantId,
    participantName,
    responseStartTime,
    onResponse,
    slide.id,
  ]);

  const handleReview = useCallback(() => {
    handleResponse("REVIEW");
  }, [handleResponse]);

  const handleReviewBetter = useCallback(() => {
    handleResponse("REVIEW_BETTER");
  }, [handleResponse]);

  const handleMastered = useCallback(() => {
    handleResponse("MASTERED");
  }, [handleResponse]);

  const handleView = useCallback(() => {
    if (!isParticipant || hasVotedForCurrentCard) return;
  }, [isParticipant, hasVotedForCurrentCard]);

  const confidenceLevel = useCallback((): 1 | 2 | 3 => {
    if (!flashcardStats || !currentCard) return 1;
    
    const cardStat = flashcardStats.flashcards.find(
      (c) => c.id === currentCard.id || c.flashcardId === currentCard.id
    );
    
    if (!cardStat) return 1;
    
    const { reviewCount, reviewBetterCount, masteredCount } = cardStat.stats;
    const total = reviewCount + reviewBetterCount + masteredCount;
    
    if (total === 0) return 1;
    
    if (masteredCount / total > 0.7) return 3;
    if (reviewBetterCount / total > 0.5) return 2;
    
    return 1;
  }, [flashcardStats, currentCard]);

  const isMastered = useCallback((): boolean => {
    return confidenceLevel() === 3;
  }, [confidenceLevel]);

  return {
    // Estado comum
    slideStats: slideStatsForSlide,
    recentResponses,
    responseCount: flashcardStats?.totalViews || responseCount,
    flashcardStats,
    currentCard,

    // Estado para participante
    currentCardIndex,
    setCurrentCardIndex,
    isFlipped,
    setIsFlipped,
    showAnswer,
    setShowAnswer,
    isSubmitting,
    lastResponse,
    error,
    showSuccess,
    hasVotedForCurrentCard,

    // Navegação para participante
    goToNextCard,
    goToPreviousCard,
    goToCard,

    // Ações para participante
    handleView,
    handleReview,
    handleReviewBetter,
    handleMastered,
    handleResponse,
    resetCard,

    // Status do card atual
    confidenceLevel: confidenceLevel(),
    isMastered: isMastered(),

    // Utilitários
    totalCards: slide.flashcards.length,

    // Informações básicas
    isCurrentSlide: currentSlideId === slide.id,
    isParticipant,

    // Debug
    debug: {
      totalViews: flashcardStats?.totalViews || responseCount,
      allResponsesCount: allResponses.length,
      hasBackendStats: !!backendFlashcardStats,
    },
  };
};