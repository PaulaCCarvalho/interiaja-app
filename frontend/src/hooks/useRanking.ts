import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { RankingSlide } from "../types/slides";
import { useSession } from "../contexts/session/useSession";
import { websocketService } from "../services/websocketService";
import type { ParticipantResponse } from "../types/session";

interface RankingItemStats {
  id: string;
  text: string;
  averagePosition: number;
  totalVotes: number;
  positions: number[];
  visualPosition: number;
  color?: string;
  percentage?: number;
}

interface RankingResponse {
  itemId: string;
  position: number;
}

export interface BackendRankingItem {
  id: string;
  text: string;
  averagePosition: number;
  totalVotes: number;
}

export interface BackendRankingStats {
  slideId: string;
  slideType: "RANKING";
  totalResponses: number;
  lastUpdate: string;
  rankings: BackendRankingItem[];
}

interface RankingResponseData {
  rankings: RankingResponse[];
}

function isRankingResponse(response: unknown): response is RankingResponseData {
  return (
    typeof response === 'object' &&
    response !== null &&
    'rankings' in response &&
    Array.isArray((response as RankingResponseData).rankings)
  );
}

interface UseRankingProps {
  slide: RankingSlide;
  isParticipant?: boolean;
  onVote?: (rankings: RankingResponse[]) => Promise<void> | void;
  sessionId?: string;
  participantId?: string;
  participantName?: string;
}

export const useRanking = ({
  slide,
  isParticipant = false,
  onVote,
  sessionId: propSessionId,
  participantId: propParticipantId,
  participantName: propParticipantName,
}: UseRankingProps) => {
  const sessionContext = useSession();
  
  // Estados para participante
  const [availableItems, setAvailableItems] = useState<
    Array<{ id: string; text: string; position: number }>
  >([]);
  const [rankedItems, setRankedItems] = useState<
    Array<{ id: string; text: string; position: number }>
  >([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [responseStartTime, setResponseStartTime] = useState<number | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Ref para evitar re-renderizações desnecessárias
  const initializedRef = useRef(false);
  const slideIdRef = useRef(slide.id);

  // Obter dados da sessão - priorizar props, depois contexto, depois localStorage
  const getSessionId = useCallback(() => {
    return propSessionId || sessionContext?.session?.id || localStorage.getItem("sessionId") || "";
  }, [propSessionId, sessionContext?.session?.id]);

  const getParticipantId = useCallback(() => {
    return propParticipantId || localStorage.getItem("participantId") || "";
  }, [propParticipantId]);

  const getParticipantName = useCallback(() => {
    return propParticipantName || localStorage.getItem("participantName") || "Participante";
  }, [propParticipantName]);

  // Funções do contexto (apenas para apresentador)
  const getSlideStats = sessionContext?.getSlideStats;
  const getRecentResponsesForSlide = sessionContext?.getRecentResponsesForSlide;
  const getAllResponsesForSlide = sessionContext?.getAllResponsesForSlide;
  const getResponseCountForSlide = sessionContext?.getResponseCountForSlide;
  const currentSlideId = sessionContext?.currentSlideId;
  const slideStats = sessionContext?.slideStats;

  const slideStatsForSlide = getSlideStats?.(slide.id);
  const recentResponses = getRecentResponsesForSlide?.(slide.id) || [];
  const allResponses = useMemo(
    () => getAllResponsesForSlide?.(slide.id) || [],
    [getAllResponsesForSlide, slide.id]
  );
  const responseCount = getResponseCountForSlide?.(slide.id) || 0;

  const backendRankingStats = useMemo((): BackendRankingStats | null => {
    if (!slideStats) return null;

    const statsForSlide = slideStats[slide.id];

    if (
      statsForSlide &&
      statsForSlide.slideType === "RANKING" &&
      "rankings" in statsForSlide &&
      statsForSlide.rankings &&
      statsForSlide.rankings.length > 0
    ) {
      return statsForSlide as unknown as BackendRankingStats;
    }

    return null;
  }, [slideStats, slide.id]);

  const getColorForPosition = useCallback(
    (index: number, totalItems: number): string => {
      if (totalItems <= 1) return "#3b82f6";

      const hueStart = 120;
      const hueEnd = 0;
      const hue = hueStart - (index / (totalItems - 1)) * (hueStart - hueEnd);
      return `hsl(${hue}, 70%, 50%)`;
    },
    [],
  );

  const extractRankingsFromResponse = useCallback(
    (response: ParticipantResponse): RankingResponse[] | null => {
      if (response.type !== "RANKING") return null;

      const responseData = response.response;
      
      if (isRankingResponse(responseData)) {
        return responseData.rankings;
      }

      if (response && typeof response === 'object' && 'rankings' in response) {
        const rankings = (response as any).rankings;
        if (Array.isArray(rankings)) {
          return rankings as RankingResponse[];
        }
      }

      return null;
    },
    [],
  );

  useEffect(() => {
    if (isParticipant && currentSlideId === slide.id) {
      setResponseStartTime(Date.now());
    } else {
      setResponseStartTime(null);
    }
  }, [isParticipant, currentSlideId, slide.id]);

  const rankingStats = useMemo((): RankingItemStats[] => {
    if (isParticipant) return [];

    if (
      backendRankingStats?.rankings &&
      backendRankingStats.rankings.length > 0
    ) {
      const sortedRankings = [...backendRankingStats.rankings];

      const backendItems = sortedRankings.map((item, index) => ({
        id: item.id,
        text: item.text,
        averagePosition: item.averagePosition || 0,
        totalVotes: item.totalVotes || 0,
        positions: [],
        visualPosition: index + 1,
        color: getColorForPosition(index, sortedRankings.length),
      }));

      return backendItems;
    }

    const rankingResponses: Array<{
      participantId: string;
      rankings: RankingResponse[];
    }> = [];

    if (
      slideStatsForSlide?.responses &&
      Array.isArray(slideStatsForSlide.responses)
    ) {
      (slideStatsForSlide.responses as ParticipantResponse[]).forEach(
        (response) => {
          const rankings = extractRankingsFromResponse(response);
          if (rankings) {
            rankingResponses.push({
              participantId: response.participantId || `unknown-${Date.now()}`,
              rankings: rankings,
            });
          }
        },
      );
    }

    (allResponses as unknown as ParticipantResponse[]).forEach((response: ParticipantResponse) => {
      if (response.slideId === slide.id) {
        const rankings = extractRankingsFromResponse(response);
        if (rankings) {
          rankingResponses.push({
            participantId: response.participantId,
            rankings: rankings,
          });
        }
      }
    });

    if (rankingResponses.length === 0) {
      return (slide.rankings || []).map((item, index) => ({
        id: item.id,
        text: item.text,
        averagePosition: 0,
        totalVotes: 0,
        positions: [],
        visualPosition: index + 1,
        color: getColorForPosition(index, slide.rankings?.length || 1),
      }));
    }

    const itemStats: Record<
      string,
      {
        id: string;
        text: string;
        positions: number[];
        sum: number;
        count: number;
      }
    > = {};

    (slide.rankings || []).forEach((item) => {
      itemStats[item.id] = {
        id: item.id,
        text: item.text,
        positions: [],
        sum: 0,
        count: 0,
      };
    });

    rankingResponses.forEach((response) => {
      response.rankings.forEach((ranking) => {
        const item = itemStats[ranking.itemId];
        if (item) {
          item.positions.push(ranking.position);
          item.sum += ranking.position;
          item.count += 1;
        }
      });
    });

    const stats: RankingItemStats[] = Object.values(itemStats).map((item) => {
      const averagePosition = item.count > 0 ? item.sum / item.count : 0;

      return {
        id: item.id,
        text: item.text,
        averagePosition,
        totalVotes: item.count,
        positions: [...item.positions],
        visualPosition: 0,
      };
    });

    return stats.map((item, index) => ({
      ...item,
      visualPosition: index + 1,
      color: getColorForPosition(index, stats.length),
    }));
  }, [
    slide.id,
    slide.rankings,
    slideStatsForSlide,
    allResponses,
    isParticipant,
    backendRankingStats,
    getColorForPosition,
    extractRankingsFromResponse,
  ]);

  // Inicializar itens para participante
  const initializeItems = useCallback(() => {
    if (!isParticipant) return;
    
    const initialItems = (slide.rankings || []).map((item) => ({
      id: item.id,
      text: item.text,
      position: 0,
    }));

    const shuffledItems = [...initialItems].sort(() => Math.random() - 0.5);
    setAvailableItems(shuffledItems);
    setRankedItems([]);
    setHasSubmitted(false);
    setShowSuccess(false);
    setError(null);
    setResponseStartTime(Date.now());
    setIsInitialized(true);
    initializedRef.current = true;
    slideIdRef.current = slide.id;
  }, [slide.rankings, isParticipant, slide.id]);

  useEffect(() => {
    if (isParticipant) {
      const shouldInitialize = 
        !initializedRef.current || 
        slideIdRef.current !== slide.id ||
        (rankedItems.length === 0 && availableItems.length === 0);
      
      if (shouldInitialize) {
        initializeItems();
      }
    }
  }, [isParticipant, slide.id, initializeItems, rankedItems.length, availableItems.length]);

  // Adicionar todos os itens de uma vez (ordem aleatória)
  const addAllItemsToRanking = useCallback(() => {
    if (!isParticipant || availableItems.length === 0 || hasSubmitted) return;
    
    const itemsToAdd = [...availableItems];
    const newRankedItems: typeof rankedItems = [];

    itemsToAdd.forEach((item, index) => {
      newRankedItems.push({
        ...item,
        position: index + 1,
      });
    });

    setRankedItems(newRankedItems);
    setAvailableItems([]);
  }, [availableItems, isParticipant, hasSubmitted]);

  const moveItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (!isParticipant || hasSubmitted) return;
      if (fromIndex === toIndex || toIndex < 0 || toIndex >= rankedItems.length)
        return;
      
      const newRankedItems = [...rankedItems];
      const [movedItem] = newRankedItems.splice(fromIndex, 1);
      newRankedItems.splice(toIndex, 0, movedItem);

      const updatedItems = newRankedItems.map((item, index) => ({
        ...item,
        position: index + 1,
      }));

      setRankedItems(updatedItems);
    },
    [rankedItems, isParticipant, hasSubmitted],
  );

  const addItemToRanking = useCallback(
    (itemId: string) => {
      if (!isParticipant || hasSubmitted) return;

      const item = availableItems.find((i) => i.id === itemId);
      if (!item) return;

      setAvailableItems((prev) => prev.filter((i) => i.id !== itemId));
      const newPosition = rankedItems.length + 1;
      const updatedItem = { ...item, position: newPosition };
      setRankedItems((prev) => [...prev, updatedItem]);
    },
    [availableItems, rankedItems.length, isParticipant, hasSubmitted],
  );

  // Remover item do ranking (participante)
  const removeItemFromRanking = useCallback(
    (itemId: string) => {
      if (!isParticipant || hasSubmitted) return;

      const item = rankedItems.find((i) => i.id === itemId);
      if (!item) return;

      const newRankedItems = rankedItems.filter((i) => i.id !== itemId);
      const reorderedItems = newRankedItems
        .map((item, index) => ({
          ...item,
          position: index + 1,
        }))
        .sort((a, b) => a.position - b.position);

      setRankedItems(reorderedItems);
      const itemWithoutPosition = { id: item.id, text: item.text, position: 0 };
      setAvailableItems((prev) => [...prev, itemWithoutPosition]);
    },
    [rankedItems, isParticipant, hasSubmitted],
  );

  // Submeter ranking (participante)
  const submitRanking = useCallback(async () => {
    if (!isParticipant) {
      console.error("[RANKING] Não é participante");
      return false;
    }

    if (rankedItems.length === 0) {
      console.error("[RANKING] Nenhum item classificado");
      setError("Você precisa classificar pelo menos um item.");
      return false;
    }

    const sessionId = getSessionId();
    const participantId = getParticipantId();
    const participantName = getParticipantName();

    if (!sessionId) {
      setError("ID da sessão não encontrado.");
      return false;
    }

    if (!participantId) {
      setError("ID do participante não encontrado.");
      return false;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const rankings = rankedItems.map((item) => ({
        itemId: item.id,
        position: item.position,
      }));
      const responseTime = responseStartTime ? Date.now() - responseStartTime : undefined;

      if (onVote) {
        await onVote(rankings);
      } else {
        websocketService.submitResponse({
          sessionId: sessionId,
          slideId: slide.id,
          participantId: participantId,
          participantName: participantName,
          response: { rankings },
          type: "RANKING",
          responseTime,
        });
      }

      setHasSubmitted(true);
      setShowSuccess(true);

      return true;
    } catch (error) {
      setError("Erro ao enviar ranking. Por favor, tente novamente.");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [
    rankedItems,
    onVote,
    slide.id,
    isParticipant,
    responseStartTime,
    getSessionId,
    getParticipantId,
    getParticipantName,
  ]);

  const resetRanking = useCallback(() => {
    if (!isParticipant) return;
    initializeItems();
  }, [initializeItems, isParticipant]);

  // Reset quando o slide muda (via efeito)
  useEffect(() => {
    if (isParticipant && currentSlideId && currentSlideId !== slide.id) {
      initializedRef.current = false;
      setIsInitialized(false);
      setRankedItems([]);
      setAvailableItems([]);
      setHasSubmitted(false);
      setShowSuccess(false);
      setError(null);
      setResponseStartTime(null);
    }
  }, [currentSlideId, slide.id, isParticipant]);

  return {
    // Estado comum
    slideStats: slideStatsForSlide,
    recentResponses,
    responseCount: backendRankingStats?.totalResponses || responseCount,
    rankingStats,

    // Estado para participante
    availableItems,
    rankedItems,
    hasSubmitted,
    isSubmitting,
    showSuccess,
    error,
    isInitialized,
    // Métodos para participante
    addItemToRanking,
    addAllItemsToRanking,
    removeItemFromRanking,
    moveItem,
    submitRanking,
    resetRanking,
    initializeItems,

    // Utilitários
    totalItems: (slide.rankings || []).length,
    maxItemsToRank: slide.settings?.maxItemsToRank,

    // Informações básicas
    isCurrentSlide: currentSlideId === slide.id,
    isParticipant,

    // Debug
    debug: {
      responseCount: backendRankingStats?.totalResponses || responseCount,
      allResponsesCount: allResponses.length,
      hasBackendStats: !!backendRankingStats,
      sessionId: getSessionId(),
      participantId: getParticipantId(),
      rankedItemsCount: rankedItems.length,
      isInitialized,
    },
  };
};