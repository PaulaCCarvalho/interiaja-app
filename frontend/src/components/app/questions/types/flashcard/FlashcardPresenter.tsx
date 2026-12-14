/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  Eye,
  PlayCircle,
  Grid,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Clock,
  Users,
  X,
  ChevronDown,
  Layers,
  RotateCcw,
  CheckCircle,
  ChevronsRight,
  User,
} from "lucide-react";
import { Button } from "../../../../ui/button";
import { Card, CardContent } from "../../../../ui/card";
import { Badge } from "../../../../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../../ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../../ui/dialog";
import type { FlashcardSlide } from "../../../../../types/slides";
import FlashcardParticipant from "../../../participant/flashcard/FlashcardParticipant";
import { useSession } from "@/contexts/session/useSession";
import { websocketService } from "@/services/websocketService";
import { isFlashcardResponseData } from "@/types/session";

interface FlashcardPresenterProps {
  slide: FlashcardSlide;
  sessionId: string;
}

type ViewMode = "grid" | "participant";

interface CardStats {
  totalViews: number;
  masteredCount: number;
  reviewBetterCount: number;
  reviewCount: number;
  accuracy: number;
  lastComprehensionLevel: string | null;
  lastViewed: string | null;
}

interface ParticipantInfo {
  id: string;
  name: string;
  isAnonymous: boolean;
  totalCards: number;
  masteredCards: number;
  inProgressCards: number;
  reviewCards: number;
  cards: Record<
    string,
    {
      comprehensionLevel: string;
      responseTime: number | null;
      lastViewed: string;
    }
  >;
}

export const FlashcardPresenter: React.FC<FlashcardPresenterProps> = ({
  slide,
  sessionId,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [localStats, setLocalStats] = useState<any>(null);
  const [selectedParticipantId, setSelectedParticipantId] = useState<
    string | null
  >(null);
  const [participantsMap, setParticipantsMap] = useState<
    Map<string, ParticipantInfo>
  >(new Map());

  const {
    slideStats,
    currentSlideStats,
    getSlideStats,
    getAllResponsesForSlide,
  } = useSession();

  const allResponses = useMemo(() => {
    return getAllResponsesForSlide?.(slide.id) || [];
  }, [getAllResponsesForSlide, slide.id]);

  const stats = useMemo(() => {
    if (localStats) return localStats;
    if (slideStats?.[slide.id]) return slideStats[slide.id];
    if (
      currentSlideStats?.slideId === slide.id &&
      currentSlideStats?.slideType === "FLASHCARD"
    )
      return currentSlideStats;
    const fetchedStats = getSlideStats?.(slide.id);
    if (fetchedStats) return fetchedStats;
    return null;
  }, [slide.id, slideStats, currentSlideStats, getSlideStats, localStats]);

  useEffect(() => {
    const handleStatsUpdated = (data: any) => {
      if (data.slideId === slide.id && data.type === "FLASHCARD") {
        setLocalStats(data.stats);
      }
    };

    const handleNewResponse = (data: any) => {
      if (data.slideId === slide.id && data.type === "FLASHCARD") {
        setLocalStats(null);
      }
    };

    websocketService.on("stats_updated", handleStatsUpdated);
    websocketService.on("new_student_response", handleNewResponse);
    websocketService.on("student_response_received", handleNewResponse);

    return () => {
      websocketService.off("stats_updated", handleStatsUpdated);
      websocketService.off("new_student_response", handleNewResponse);
      websocketService.off("student_response_received", handleNewResponse);
    };
  }, [slide.id]);

  useEffect(() => {
    const newParticipantsMap = new Map<string, ParticipantInfo>();

    const participantStatsArray = stats?.participantStats ?? [];
    if (Array.isArray(participantStatsArray)) {
      for (const pStats of participantStatsArray) {
        const pid = pStats.participantId || pStats.id;
        if (!pid) continue;

        newParticipantsMap.set(pid, {
          id: pid,
          name: pStats.name || `Participante ${pid.substring(0, 6)}`,
          isAnonymous: pStats.isAnonymous || false,
          totalCards: pStats.totalCards || 0,
          masteredCards: pStats.masteredCards || 0,
          inProgressCards: pStats.inProgressCards || 0,
          reviewCards: pStats.reviewCards || 0,
          cards: pStats.cards || {},
        });
      }
    }

    const participantList = stats?.participants ?? [];
    if (Array.isArray(participantList)) {
      for (const participant of participantList) {
        const pid = participant.id || participant.participantId;
        if (!pid || newParticipantsMap.has(pid)) continue;

        newParticipantsMap.set(pid, {
          id: pid,
          name:
            participant.name ||
            participant.participantName ||
            `Participante ${pid.substring(0, 6)}`,
          isAnonymous: participant.isAnonymous || false,
          totalCards: 0,
          masteredCards: 0,
          inProgressCards: 0,
          reviewCards: 0,
          cards: {},
        });
      }
    }

    const flashcardsData = stats?.flashcards ?? stats?.flashcardCardsStats ?? [];
    for (const card of flashcardsData) {
      const participantData =
        card.stats?.participantData ?? card.participantData;
      if (participantData && typeof participantData === "object") {
        for (const [pid, data] of Object.entries(participantData) as [
          string,
          any,
        ][]) {
          let p = newParticipantsMap.get(pid);
          if (!p) {
            p = {
              id: pid,
              name:
                data.participantName || `Participante ${pid.substring(0, 6)}`,
              isAnonymous: !data.participantName,
              totalCards: 0,
              masteredCards: 0,
              inProgressCards: 0,
              reviewCards: 0,
              cards: {},
            };
            newParticipantsMap.set(pid, p);
          }

          const existingCard = p.cards[card.id || card.flashcardId];
          const newCardData = {
            comprehensionLevel: data.comprehensionLevel,
            responseTime: data.responseTime,
            lastViewed: data.lastViewed,
          };

          if (!existingCard) {
            p.totalCards++;
            switch (data.comprehensionLevel) {
              case "MASTERED":
                p.masteredCards++;
                break;
              case "REVIEW_BETTER":
                p.inProgressCards++;
                break;
              case "REVIEW":
                p.reviewCards++;
                break;
            }
          } else {
            switch (existingCard.comprehensionLevel) {
              case "MASTERED":
                p.masteredCards--;
                break;
              case "REVIEW_BETTER":
                p.inProgressCards--;
                break;
              case "REVIEW":
                p.reviewCards--;
                break;
            }
            switch (data.comprehensionLevel) {
              case "MASTERED":
                p.masteredCards++;
                break;
              case "REVIEW_BETTER":
                p.inProgressCards++;
                break;
              case "REVIEW":
                p.reviewCards++;
                break;
            }
          }

          p.cards[card.id || card.flashcardId] = newCardData;
        }
      }
    }

    for (const response of allResponses) {
      if (!isFlashcardResponseData(response.response)) continue;

      const pid = response.participantId;
      const { cardId, comprehensionLevel, responseTime } = response.response;
      const timestamp = response.timestamp;

      if (!pid || !cardId || !comprehensionLevel) continue;

      let p = newParticipantsMap.get(pid);
      if (!p) {
        p = {
          id: pid,
          name:
            response.participantName || `Participante ${pid.substring(0, 6)}`,
          isAnonymous: response.isAnonymous || false,
          totalCards: 0,
          masteredCards: 0,
          inProgressCards: 0,
          reviewCards: 0,
          cards: {},
        };
        newParticipantsMap.set(pid, p);
      }

      const existing = p.cards[cardId];
      if (!existing || timestamp > existing.lastViewed) {
        if (existing) {
          switch (existing.comprehensionLevel) {
            case "MASTERED":
              p.masteredCards--;
              break;
            case "REVIEW_BETTER":
              p.inProgressCards--;
              break;
            case "REVIEW":
              p.reviewCards--;
              break;
          }
        }

        p.cards[cardId] = {
          comprehensionLevel,
          responseTime: responseTime ?? null,
          lastViewed: timestamp,
        };
      }
    }

    for (const p of newParticipantsMap.values()) {
      const cardEntries = Object.entries(p.cards);
      p.totalCards = cardEntries.length;
      p.masteredCards = 0;
      p.inProgressCards = 0;
      p.reviewCards = 0;

      for (const [, cardData] of cardEntries) {
        switch (cardData.comprehensionLevel) {
          case "MASTERED":
            p.masteredCards++;
            break;
          case "REVIEW_BETTER":
            p.inProgressCards++;
            break;
          case "REVIEW":
            p.reviewCards++;
            break;
        }
      }
    }

    setParticipantsMap(newParticipantsMap);
  }, [stats, allResponses]);

  const participants = useMemo(() => {
    return Array.from(participantsMap.values())
      .filter((p) => p.totalCards > 0)
      .sort((a, b) => {
        if (a.isAnonymous !== b.isAnonymous) return a.isAnonymous ? 1 : -1;
        return a.name.localeCompare(b.name);
      });
  }, [participantsMap]);

  const selectedParticipant = useMemo(() => {
    if (!selectedParticipantId) return null;
    return participantsMap.get(selectedParticipantId) || null;
  }, [selectedParticipantId, participantsMap]);

  const getCardStats = useCallback(
    (cardId: string): CardStats => {
      if (selectedParticipantId && selectedParticipant) {
        const cardData = selectedParticipant.cards[cardId];
        if (cardData) {
          const isMastered = cardData.comprehensionLevel === "MASTERED";
          const isReviewBetter =
            cardData.comprehensionLevel === "REVIEW_BETTER";
          return {
            totalViews: 1,
            masteredCount: isMastered ? 1 : 0,
            reviewBetterCount: isReviewBetter ? 1 : 0,
            reviewCount: !isMastered && !isReviewBetter ? 1 : 0,
            accuracy: isMastered ? 100 : isReviewBetter ? 50 : 0,
            lastComprehensionLevel: cardData.comprehensionLevel,
            lastViewed: cardData.lastViewed,
          };
        }
        return {
          totalViews: 0,
          masteredCount: 0,
          reviewBetterCount: 0,
          reviewCount: 0,
          accuracy: 0,
          lastComprehensionLevel: null,
          lastViewed: null,
        };
      }

      const allFlashcardsStats = stats?.flashcards ?? stats?.flashcardCardsStats;
      if (allFlashcardsStats && Array.isArray(allFlashcardsStats)) {
        const cardStat = allFlashcardsStats.find(
          (c: any) => c.id === cardId || c.flashcardId === cardId,
        );
        if (cardStat?.stats) {
          const s = cardStat.stats;
          return {
            totalViews: s.totalViews || 0,
            masteredCount: s.masteredCount || 0,
            reviewBetterCount: s.reviewBetterCount || 0,
            reviewCount: s.reviewCount || 0,
            accuracy: s.accuracy || 0,
            lastComprehensionLevel: s.lastComprehensionLevel || null,
            lastViewed: s.lastViewed || null,
          };
        }
      }

      let totalViews = 0,
        masteredCount = 0,
        reviewBetterCount = 0,
        reviewCount = 0;
      let lastViewed: string | null = null;

      for (const p of participantsMap.values()) {
        const cardData = p.cards[cardId];
        if (cardData) {
          totalViews++;
          if (!lastViewed || cardData.lastViewed > lastViewed) {
            lastViewed = cardData.lastViewed;
          }
          switch (cardData.comprehensionLevel) {
            case "MASTERED":
              masteredCount++;
              break;
            case "REVIEW_BETTER":
              reviewBetterCount++;
              break;
            case "REVIEW":
              reviewCount++;
              break;
          }
        }
      }

      return {
        totalViews,
        masteredCount,
        reviewBetterCount,
        reviewCount,
        accuracy:
          totalViews > 0 ? Math.round((masteredCount / totalViews) * 100) : 0,
        lastComprehensionLevel: null,
        lastViewed,
      };
    },
    [stats, selectedParticipantId, selectedParticipant, participantsMap],
  );

  const cardsByStatus = useMemo(() => {
    if (!selectedParticipantId || !selectedParticipant) {
      return { needReview: [], inProgress: [], mastered: [], noInteraction: [] };
    }

    const needReview: any[] = [];
    const inProgress: any[] = [];
    const mastered: any[] = [];
    const noInteraction: any[] = [];

    for (const card of slide.flashcards) {
      const cardData = selectedParticipant.cards[card.id];
      if (!cardData) {
        noInteraction.push(card);
      } else if (cardData.comprehensionLevel === "MASTERED") {
        mastered.push(card);
      } else if (cardData.comprehensionLevel === "REVIEW_BETTER") {
        inProgress.push(card);
      } else {
        needReview.push(card);
      }
    }

    return { needReview, inProgress, mastered, noInteraction };
  }, [slide.flashcards, selectedParticipantId, selectedParticipant]);

  const cardIndexMap = useMemo(() => {
    return slide.flashcards.reduce<Record<string, number>>(
      (map, card, index) => {
        map[card.id] = index + 1;
        return map;
      },
      {},
    );
  }, [slide.flashcards]);

  const truncateText = (t: string, l = 60) =>
    t ? (t.length <= l ? t : t.substring(0, l) + "...") : "";
  const handleShowPreview = (cardId: string) => {
    setPreviewCardId(cardId);
    setShowPreviewDialog(true);
  };

  const renderCard = (
    card: any,
    index: number,
    highlightClass?: string,
    statusBadge?: { text: string; className: string },
  ) => {
    const cs = getCardStats(card.id);
    const iv = !!selectedParticipantId;
    const cardNumber = cardIndexMap[card.id] ?? index + 1;

    return (
      <Card
        key={card.id}
        className={`relative group overflow-hidden border-0 shadow-md hover:shadow-lg transition-all duration-300 
                   hover:-translate-y-1 bg-white rounded-lg py-0 h-full m-1 gap-2 relative ${highlightClass || ""}`}
      >
        {iv && cs.totalViews > 0 && (
          <div
            className={`h-1 w-full ${
              cs.lastComprehensionLevel === "MASTERED"
                ? "bg-gradient-to-r from-green-400 to-green-600"
                : cs.lastComprehensionLevel === "REVIEW_BETTER"
                  ? "bg-gradient-to-r from-yellow-400 to-yellow-600"
                  : "bg-gradient-to-r from-red-400 to-red-600"
            }`}
          />
        )}
        {!iv && cs.totalViews > 0 && (
          <div className="h-1 w-full bg-gradient-to-r from-purple-400 to-purple-600" />
        )}

        <CardContent className="px-2 h-full flex flex-col">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 flex-wrap my-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold 
                             bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-sm">
                #{cardNumber}
              </span>
            </div>

            <button
              onClick={() => handleShowPreview(card.id)}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200
                       p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-purple-600"
              title="Visualizar card"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-gray-50 to-white p-3 mb-3 
                        flex-1 min-h-[70px] shadow-inner">
            <div className="space-y-2">
              <div>
                <p className="text-xs font-medium text-gray-500 mb-0.5">
                  FRENTE
                </p>
                <p
                  className="text-sm text-gray-800 line-clamp-2 leading-relaxed"
                  title={card.front}
                >
                  {truncateText(card.front, 50)}
                </p>
              </div>
              <div className="border-t border-gray-100 pt-2">
                <p className="text-xs font-medium text-gray-500 mb-0.5">
                  VERSO
                </p>
                <p
                  className="text-sm text-gray-600 line-clamp-2 leading-relaxed"
                  title={card.back}
                >
                  {truncateText(card.back, 50)}
                </p>
              </div>
            </div>
          </div>

          {iv && cs.totalViews > 0 && (
            <div className="mb-2">
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium
                ${
                  cs.lastComprehensionLevel === "MASTERED"
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : cs.lastComprehensionLevel === "REVIEW_BETTER"
                      ? "bg-yellow-50 text-yellow-700 border border-yellow-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {cs.lastComprehensionLevel === "MASTERED" && (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                {cs.lastComprehensionLevel === "REVIEW_BETTER" && (
                  <HelpCircle className="w-3 h-3" />
                )}
                {cs.lastComprehensionLevel === "REVIEW" && (
                  <AlertCircle className="w-3 h-3" />
                )}
                {cs.lastComprehensionLevel === "MASTERED"
                  ? "Dominado"
                  : cs.lastComprehensionLevel === "REVIEW_BETTER"
                    ? "Em Progresso"
                    : "Precisa Revisar"}
              </span>
            </div>
          )}

          {cs.totalViews === 0 && (
            <div className="flex items-center justify-center gap-2 text-xs text-gray-400 mb-4">
              <Clock className="w-3.5 h-3.5 animate-pulse" />
              <span>Aguardando interação</span>
            </div>
          )}

          {!iv && cs.totalViews > 0 && (
            <div className="mt-auto space-y-2 my-4">
              <div className="flex justify-between items-center text-xs text-gray-600">
                <span className="font-medium">Domínio</span>
                <span className="font-bold text-green-600">{cs.accuracy}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-green-400 to-green-600"
                  style={{ width: `${cs.accuracy}%` }}
                />
              </div>
              <div className="flex justify-between items-center gap-1 text-xs text-gray-500">
                <span className="flex items-center gap-1" title="Participantes">
                  <Users className="w-3 h-3 text-purple-500" />
                  {cs.totalViews}
                </span>
                <span className="flex items-center gap-1" title="Dominaram">
                  <CheckCircle2 className="w-3 h-3 text-green-500" />
                  {cs.masteredCount}
                </span>
                <span className="flex items-center gap-1" title="Em progresso">
                  <HelpCircle className="w-3 h-3 text-yellow-500" />
                  {cs.reviewBetterCount}
                </span>
                <span className="flex items-center gap-1" title="Revisar">
                  <AlertCircle className="w-3 h-3 text-red-500" />
                  {cs.reviewCount}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (viewMode === "participant") {
    return (
      <div className="w-full h-full flex flex-col">
        <div className="flex justify-center items-center mb-4 sm:mb-7">
          <Button
            variant="outline"
            onClick={() => setViewMode("grid")}
            className="flex items-center gap-2 text-xs sm:text-sm"
          >
            <Grid className="w-4 h-4" /> Voltar para Visão do Professor
          </Button>
        </div>
        <div className="flex-1 overflow-auto">
          <FlashcardParticipant
            slide={slide}
            sessionId={sessionId}
            isPresenterView={true}
            disabledButtons={true}
          />
        </div>
      </div>
    );
  }

  const iv = !!selectedParticipantId;

  return (
    <div className="h-full w-full flex flex-col p-2 sm:p-4">
      {/* Header de análise */}
      <div className="mb-2 sm:mb-4 flex-shrink-0">
        <Card className="w-full border-0 shadow-lg bg-white/90 backdrop-blur-sm">
          <CardContent className="px-3 sm:px-4 py-2 sm:py-0">
            <div className="flex items-center justify-center gap-1 sm:gap-2 flex-wrap mb-2 flex-col">
              <h3 className="text-base sm:text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent text-center">
                Flashcards - Análise das Interações
              </h3>
              <div className="flex items-center gap-1.5 sm:gap-3 flex-wrap justify-center">
                <div className="flex items-center gap-1 text-xs sm:text-sm text-gray-600 bg-gray-50 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg">
                  <Layers className="w-3 h-3 sm:w-4 sm:h-4 text-purple-500" />
                  <span>{slide.flashcards.length} cards</span>
                </div>

                <div className="flex items-center gap-1 text-xs sm:text-sm text-gray-600 bg-gray-50 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg">
                  <Users className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" />
                  <span>{participants.length} participante(s)</span>
                </div>
              </div>
            </div>

            {participants.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-4 mb-2">
                <div className="flex items-center gap-1 min-w-0">
                  <div className="relative group flex-1 min-w-0">
                    <select
                      value={selectedParticipantId || "all"}
                      onChange={(e) =>
                        setSelectedParticipantId(
                          e.target.value === "all" ? null : e.target.value,
                        )
                      }
                      className="appearance-none w-full h-8 sm:h-10 pl-8 sm:pl-10 pr-8 sm:pr-10 rounded-lg border border-gray-200 bg-white 
                         text-xs sm:text-sm font-medium text-gray-700 
                         hover:border-purple-300 hover:bg-purple-50/50
                         focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent
                         cursor-pointer transition-all duration-200"
                    >
                      <option value="all">
                        Todos os participantes ({participants.length})
                      </option>
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>

                    <Users className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-gray-400 
                             group-hover:text-purple-500 transition-colors pointer-events-none z-10" />

                    <ChevronDown className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-gray-400 
                                group-hover:text-purple-500 transition-colors pointer-events-none z-10" />

                    {selectedParticipantId && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full border-2 border-white z-20" />
                    )}
                  </div>

                  {iv && selectedParticipantId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedParticipantId(null)}
                      className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors h-8 w-8 p-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <Button
                  onClick={() => setViewMode("participant")}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-purple-700 
                   hover:from-purple-700 hover:to-purple-800 text-white font-medium
                   shadow-md hover:shadow-lg transition-all duration-200 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg
                   text-xs sm:text-sm w-full sm:w-auto"
                >
                  <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="truncate">
                    Visualizar como Participante
                  </span>
                </Button>
              </div>
            )}

            <div className="flex min-w-0 items-center justify-center gap-2 sm:gap-4 mt-2 sm:mt-4">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {iv && selectedParticipant && (
                  <>
                    <span className="flex text-xs sm:text-base items-center font-medium text-purple-600 bg-purple-100 px-2 sm:px-4 py-0.5 sm:py-1 rounded-lg">
                      <User className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1" />{" "}
                      {selectedParticipant.name}
                    </span>
                    <ChevronsRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-green-700 bg-green-50 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-lg">
                      <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" />
                      <span>
                        {selectedParticipant.masteredCards} dominados
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-yellow-700 bg-yellow-50 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-lg">
                      <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-500" />
                      <span>
                        {selectedParticipant.inProgressCards} em progresso
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-purple-700 bg-purple-50 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-lg">
                      <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 text-purple-500" />
                      <span>
                        {selectedParticipant.reviewCards} para revisar
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {iv ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <Tabs defaultValue="all" className="w-full h-full flex flex-col">
            <div className="flex-shrink-0 mb-2 sm:mb-3 -mx-2 px-2 sm:mx-0 sm:px-0 overflow-x-auto sm:overflow-visible">
              <TabsList
                variant="line"
                className="inline-flex w-max min-w-full sm:flex sm:w-full max-w-3xl justify-start sm:justify-center"
              >
                <TabsTrigger
                  value="all"
                  className="text-xs sm:text-sm whitespace-nowrap px-2 sm:px-3 shrink-0"
                >
                  Todos{" "}
                  <Badge
                    variant="secondary"
                    className="ml-1 sm:ml-2 text-[10px] sm:text-xs"
                  >
                    {slide.flashcards.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger
                  value="needReview"
                  className="text-xs sm:text-sm whitespace-nowrap px-2 sm:px-3 shrink-0"
                >
                  Revisar{" "}
                  {cardsByStatus.needReview.length > 0 && (
                    <Badge
                      variant="destructive"
                      className="ml-1 sm:ml-2 text-[10px] sm:text-xs"
                    >
                      {cardsByStatus.needReview.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="inProgress"
                  className="text-xs sm:text-sm whitespace-nowrap px-2 sm:px-3 shrink-0"
                >
                  Progresso{" "}
                  {cardsByStatus.inProgress.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 sm:ml-2 text-[10px] sm:text-xs bg-yellow-100 text-yellow-700"
                    >
                      {cardsByStatus.inProgress.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="mastered"
                  className="text-xs sm:text-sm whitespace-nowrap px-2 sm:px-3 shrink-0"
                >
                  Dominados{" "}
                  {cardsByStatus.mastered.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 sm:ml-2 text-[10px] sm:text-xs bg-green-100 text-green-700"
                    >
                      {cardsByStatus.mastered.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              <TabsContent value="all" className="h-full mt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 auto-rows-fr pb-4">
                  {slide.flashcards.map((card, i) => renderCard(card, i))}
                </div>
              </TabsContent>
              <TabsContent value="needReview" className="h-full mt-0">
                {cardsByStatus.needReview.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 auto-rows-fr pb-4">
                    {cardsByStatus.needReview.map((card, i) =>
                      renderCard(card, i, "border-red-200 bg-red-50/30", {
                        text: "Revisar",
                        className: "bg-red-100 text-red-700",
                      }),
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum card precisa revisão.
                  </div>
                )}
              </TabsContent>
              <TabsContent value="inProgress" className="h-full mt-0">
                {cardsByStatus.inProgress.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 auto-rows-fr pb-4">
                    {cardsByStatus.inProgress.map((card, i) =>
                      renderCard(card, i, "border-yellow-200 bg-yellow-50/30", {
                        text: "Em Progresso",
                        className: "bg-yellow-100 text-yellow-700",
                      }),
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum card em progresso.
                  </div>
                )}
              </TabsContent>
              <TabsContent value="mastered" className="h-full mt-0">
                {cardsByStatus.mastered.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 auto-rows-fr pb-4">
                    {cardsByStatus.mastered.map((card, i) =>
                      renderCard(card, i, "border-green-200 bg-green-50/30", {
                        text: "Dominado",
                        className: "bg-green-100 text-green-700",
                      }),
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum card dominado ainda.
                  </div>
                )}
              </TabsContent>
            </div>
          </Tabs>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 auto-rows-fr pb-7">
            {slide.flashcards.map((card, i) => renderCard(card, i))}
          </div>
        </div>
      )}

      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-h-[80vh] overflow-auto w-[90vw] max-w-2xl sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Visualização do Participante</DialogTitle>
          </DialogHeader>
          {previewCardId && (
            <div className="p-2 sm:p-4">
              <FlashcardParticipant
                slide={{
                  ...slide,
                  flashcards: slide.flashcards.filter(
                    (c) => c.id === previewCardId,
                  ),
                }}
                sessionId={sessionId}
                isPresenterView={true}
                disabledButtons={true}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};