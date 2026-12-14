/* eslint-disable @typescript-eslint/no-explicit-any */
import { SlideType, type Participant } from "./slides";
import type { WordSubmission } from "./wordCloud";
import type { OpenEndedSubmission } from "./openEnded";
import type { ScaleResponse as ScaleResponseType } from "./scale";
import type {
  FlashcardStats as FlashcardCardStats,
  ComprehensionLevel,
} from "./flashcard";


export interface MultipleChoiceOptionDTO {
  id: string;
  text: string;
  votes?: number;
  color?: string;
  isCorrect?: boolean;
}

export interface WordCloudSubmissionDTO {
  id: string;
  text: string;
  count: number;
}

export interface OpenEndedSubmissionDTO {
  id: string;
  text: string;
  participantId?: string;
  participantName?: string;
  createdAt?: string;
}

export interface ScaleResponseDTO {
  id: string;
  optionId: string;
  value: number;
  optionText?: string;
  participantId?: string;
  participantName?: string;
  createdAt: string;
}

export interface RankingDTO {
  id: string;
  text: string;
  averagePosition: number;
  totalVotes: number;
}

export interface FlashcardCardStatsDTO {
  flashcardId: string;
  totalViews: number;
  correctAnswers: number;
  wrongAnswers: number;
  reviewCount?: number;
  reviewBetterCount?: number;
  masteredCount?: number;
  accuracy?: number;
  lastViewed?: string | null;
  lastComprehensionLevel?: ComprehensionLevel | null;
  averageResponseTime?: number | null;
  participantData?: Record<string, unknown>;
}

export interface ParticipantResponseDTO {
  id: string;
  participantId: string;
  participantName: string;
  slideId: string;
  response: ResponseData;
  timestamp: string;
  type: string;
  isAnonymous?: boolean;
}

export interface SlideStatsDTO {
  slideId: string;
  totalResponses: number;
  slideType: string;
  totalViews?: number;
  totalCards?: number;
  cardsWithStats?: number;
  totalReview?: number;
  totalReviewBetter?: number;
  totalMastered?: number;
  overallAccuracy?: number;
  options?: MultipleChoiceOptionDTO[];
  submissions?: WordCloudSubmissionDTO[];
  openEndedSubmissions?: OpenEndedSubmissionDTO[];
  scaleResponses?: ScaleResponseDTO[];
  rankings?: RankingDTO[];
  flashcardCardsStats?: FlashcardCardStatsDTO[];
  flashcards?: FlashcardCardStatsDTO[];
  participants?: Array<{
    id?: string;
    participantId?: string;
    name?: string;
    isAnonymous?: boolean;
  }>;
  participantStats?: Array<Record<string, unknown>>;
  responses?: ParticipantResponseDTO[];
  lastUpdate?: string;
}

type MultipleChoiceResponse = {
  optionId: string | string[];
  text?: string;
  value?: number;
};

type QuizResponse = { question: string } | { text: string };

type WordCloudResponse = {
  text: string;
};

type OpenEndedResponse = {
  text: string;
};

type ScaleResponseData = {
  optionId: string;
  value: number;
};

type RankingResponse = {
  rankings: Array<{
    itemId: string;
    position: number;
  }>;
};

export type FlashcardResponseData = {
  cardId: string;
  comprehensionLevel: "REVIEW" | "REVIEW_BETTER" | "MASTERED";
  responseTime?: number;
};

export function isFlashcardResponseData(
  data: ResponseData,
): data is FlashcardResponseData {
  return (
    typeof data === "object" &&
    data !== null &&
    "cardId" in data &&
    "comprehensionLevel" in data
  );
}

export type ResponseData =
  | MultipleChoiceResponse
  | QuizResponse
  | WordCloudResponse
  | OpenEndedResponse
  | ScaleResponseData
  | RankingResponse
  | FlashcardResponseData;

export interface SessionStats {
  totalParticipants: number;
  totalResponses: number;
  activeParticipants: number;
  lastActivity: string | null;
}

export interface ParticipantResponse {
  isAnonymous: boolean;
  sessionId: any;
  id: string;
  participantId: string;
  participantName: string;
  slideId: string;
  response: ResponseData;
  timestamp: string;
  type: string;
}

export interface SlideStats {
  slideId: string;
  totalResponses: number;
  slideType: string;
  totalViews?: number;
  totalCards?: number;
  cardsWithStats?: number;
  totalReview?: number;
  totalReviewBetter?: number;
  totalMastered?: number;
  overallAccuracy?: number;
  options?: MultipleChoiceOptionDTO[];
  submissions?: WordSubmission[];
  openEndedSubmissions?: OpenEndedSubmission[];
  scaleResponses?: ScaleResponseType[];
  rankings?: RankingDTO[];
  flashcardCardsStats?: FlashcardCardStats[];
  flashcards?: FlashcardCardStats[];
  participants?: Array<{
    id?: string;
    participantId?: string;
    name?: string;
    isAnonymous?: boolean;
  }>;
  participantStats?: Array<Record<string, unknown>>;
  responses?: ParticipantResponse[];
  lastUpdate?: string;
}


export interface MultipleChoiceStats extends SlideStats {
  options: NonNullable<SlideStats["options"]>;
}

export interface WordCloudStats extends SlideStats {
  submissions: NonNullable<SlideStats["submissions"]>;
}

export interface OpenEndedStats extends SlideStats {
  openEndedSubmissions: NonNullable<SlideStats["openEndedSubmissions"]>;
}

export interface ScaleStats extends SlideStats {
  scaleResponses: NonNullable<SlideStats["scaleResponses"]>;
}

export interface RankingStats extends SlideStats {
  rankings: NonNullable<SlideStats["rankings"]>;
}

export interface FlashcardStats extends SlideStats {
  flashcardCardsStats: NonNullable<SlideStats["flashcardCardsStats"]>;
  flashcards: NonNullable<SlideStats["flashcards"]>;
}

export interface QuizStats extends SlideStats {
  options: NonNullable<SlideStats["options"]>;
  totalCorrect?: number;
  totalIncorrect?: number;
  averageScore?: number;
}

export function isMultipleChoiceStats(
  stats: SlideStats,
): stats is MultipleChoiceStats {
  return (
    (stats.slideType === SlideType.MULTIPLE_CHOICE ||
      stats.slideType === "MULTIPLE_CHOICE") &&
    !!stats.options &&
    stats.options.length > 0
  );
}

export function isWordCloudStats(stats: SlideStats): stats is WordCloudStats {
  return (
    (stats.slideType === SlideType.WORD_CLOUD ||
      stats.slideType === "WORD_CLOUD") &&
    !!stats.submissions &&
    stats.submissions.length > 0
  );
}

export function isOpenEndedStats(stats: SlideStats): stats is OpenEndedStats {
  return (
    (stats.slideType === SlideType.OPEN_ENDED ||
      stats.slideType === "OPEN_ENDED") &&
    !!stats.openEndedSubmissions &&
    stats.openEndedSubmissions.length > 0
  );
}

export function isScaleStats(stats: SlideStats): stats is ScaleStats {
  return (
    (stats.slideType === SlideType.SCALE || stats.slideType === "SCALE") &&
    !!stats.scaleResponses &&
    stats.scaleResponses.length > 0
  );
}

export function isRankingStats(stats: SlideStats): stats is RankingStats {
  return (
    (stats.slideType === SlideType.RANKING || stats.slideType === "RANKING") &&
    !!stats.rankings &&
    stats.rankings.length > 0
  );
}

export function isQuizStats(stats: SlideStats): stats is QuizStats {
  return (
    (stats.slideType === SlideType.QUIZ || stats.slideType === "QUIZ") &&
    !!stats.options &&
    stats.options.length > 0
  );
}

export function isFlashcardStats(stats: SlideStats): stats is FlashcardStats {
  return (
    (stats.slideType === SlideType.FLASHCARD ||
      stats.slideType === "FLASHCARD") &&
    ((!!stats.flashcardCardsStats && stats.flashcardCardsStats.length > 0) ||
      (!!stats.flashcards && stats.flashcards.length > 0))
  );
}

interface BackendOption {
  id: string;
  text?: string;
  votes?: number;
  color?: string;
  isCorrect?: boolean;
}

interface BackendSubmission {
  id: string;
  text?: string;
  count?: number;
  [key: string]: unknown;
}

interface BackendResponse {
  id: string;
  optionId?: string;
  value?: number;
  optionText?: string;
  participantId?: string;
  participantName?: string;
  createdAt?: string;
  timestamp?: string;
  text?: string;
  response?: {
    text?: string;
    [key: string]: unknown;
  };
  userId?: string;
}

interface BackendRanking {
  id: string;
  text: string;
  averagePosition?: number;
  totalVotes?: number;
}

interface BackendFlashcard {
  id: string;
  front?: string;
  back?: string;
  position?: number;
  stats?: {
    totalViews?: number;
    correctAnswers?: number;
    wrongAnswers?: number;
    reviewCount?: number;
    reviewBetterCount?: number;
    masteredCount?: number;
    accuracy?: number;
    lastViewed?: string;
    lastComprehensionLevel?: ComprehensionLevel;
    averageResponseTime?: number;
    participantData?: Record<string, unknown>;
  };
  participantData?: Record<string, unknown>;
}

interface BackendData {
  totalResponses?: number;
  totalViews?: number;
  totalCards?: number;
  cardsWithStats?: number;
  totalReview?: number;
  totalReviewBetter?: number;
  totalMastered?: number;
  overallAccuracy?: number;
  options?: BackendOption[];
  submissions?: BackendSubmission[];
  openEndedSubmissions?: BackendSubmission[];
  responses?: BackendResponse[];
  rankings?: BackendRanking[];
  flashcards?: BackendFlashcard[];
  flashcardCardsStats?: FlashcardCardStatsDTO[];
  participants?: Array<{
    id?: string;
    participantId?: string;
    name?: string;
    isAnonymous?: boolean;
  }>;
  participantStats?: Array<Record<string, unknown>>;
  stats?: {
    flashcards?: BackendFlashcard[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}


export type FlashcardViewsSource =
  | SlideStats
  | {
      totalViews?: number;
      flashcardCardsStats?: Array<{ totalViews?: number }>;
      flashcards?: Array<{
        stats?: { totalViews?: number };
        totalViews?: number;
      }>;
    }
  | null
  | undefined;

export type FlashcardParticipantStatsSource = FlashcardViewsSource & {
  participantStats?: Array<{ participantId?: string }>;
  participants?: Array<{ id?: string; participantId?: string }>;
  flashcards?: Array<{
    stats?: { participantData?: Record<string, unknown> };
    participantData?: Record<string, unknown>;
  }>;
  flashcardCardsStats?: Array<{
    stats?: { participantData?: Record<string, unknown> };
    participantData?: Record<string, unknown>;
  }>;
};

/** Soma de totalViews por card (interações por card, NÃO participantes únicos). */
function getSummedCardViews(stats: FlashcardParticipantStatsSource): number {
  let sum = 0;
  for (const cards of [stats?.flashcards, stats?.flashcardCardsStats]) {
    if (!Array.isArray(cards)) continue;
    for (const card of cards) {
      const cardRecord = card as {
        totalViews?: number;
        stats?: { totalViews?: number };
      };
      sum += cardRecord.stats?.totalViews ?? cardRecord.totalViews ?? 0;
    }
  }
  return sum;
}

export function getFlashcardTotalViews(stats: FlashcardViewsSource): number {
  if (!stats) return 0;

  const record = stats as FlashcardParticipantStatsSource;
  const totalViews = record.totalViews;

  // totalViews do backend = participantes únicos no slide (não soma por card)
  if (typeof totalViews === "number" && totalViews > 0) {
    const cardSum = getSummedCardViews(record);
    if (cardSum === 0 || totalViews !== cardSum) {
      return totalViews;
    }
  }

  if ("totalResponses" in stats && typeof stats.totalResponses === "number") {
    return stats.totalResponses;
  }

  return 0;
}

/** Coleta IDs de participantes únicos a partir das estatísticas de flashcard. */
export function collectFlashcardUniqueParticipantIds(
  stats: FlashcardParticipantStatsSource,
): Set<string> {
  const ids = new Set<string>();
  if (!stats) return ids;

  const record = stats as FlashcardParticipantStatsSource & Record<string, unknown>;

  if (Array.isArray(record.participantStats)) {
    for (const p of record.participantStats) {
      if (p.participantId) ids.add(p.participantId);
    }
  }

  if (Array.isArray(record.participants)) {
    for (const p of record.participants) {
      const id = p.id ?? p.participantId;
      if (id) ids.add(id);
    }
  }

  for (const cards of [record.flashcards, record.flashcardCardsStats]) {
    if (!Array.isArray(cards)) continue;
    for (const card of cards) {
      const participantData = card.stats?.participantData ?? card.participantData;
      if (participantData && typeof participantData === "object") {
        Object.keys(participantData).forEach((pid) => ids.add(pid));
      }
    }
  }

  return ids;
}

/** Participantes únicos que interagiram em um slide de flashcard. */
export function countFlashcardUniqueParticipants(
  stats: FlashcardParticipantStatsSource,
): number {
  const ids = collectFlashcardUniqueParticipantIds(stats);
  if (ids.size > 0) return ids.size;

  return getFlashcardTotalViews(stats);
}

export function resolveFlashcardUniqueParticipants(
  sources: FlashcardParticipantStatsSource[],
  responsesCount = 0,
): number {
  const allIds = new Set<string>();

  for (const source of sources) {
    if (!source) continue;
    collectFlashcardUniqueParticipantIds(source).forEach((id) =>
      allIds.add(id),
    );
  }

  if (allIds.size > 0) return allIds.size;
  if (responsesCount > 0) return responsesCount;

  let best = 0;
  for (const source of sources) {
    if (!source) continue;
    const count = countFlashcardUniqueParticipants(source);
    if (count <= 0) continue;
    best = best === 0 ? count : Math.min(best, count);
  }

  return best;
}
export function toSlideStatsDTO(
  slideId: string,
  slideType: string,
  backendData: BackendData,
): SlideStatsDTO {
  const baseDTO: SlideStatsDTO = {
    slideId,
    slideType: slideType || "UNKNOWN",
    totalResponses: backendData.totalResponses || 0,
    totalViews: backendData.totalViews,
    totalCards: backendData.totalCards,
    cardsWithStats: backendData.cardsWithStats,
    totalReview: backendData.totalReview,
    totalReviewBetter: backendData.totalReviewBetter,
    totalMastered: backendData.totalMastered,
    overallAccuracy: backendData.overallAccuracy,
    lastUpdate: new Date().toISOString(),
  };

  switch (slideType) {
    case SlideType.MULTIPLE_CHOICE:
    case "MULTIPLE_CHOICE":
    case SlideType.QUIZ:
    case "QUIZ":
      return {
        ...baseDTO,
        options:
          backendData.options?.map((opt: BackendOption) => ({
            id: opt.id,
            text: opt.text || "",
            votes: opt.votes || 0,
            color: opt.color,
            isCorrect: opt.isCorrect,
          })) || [],
      };

    case SlideType.WORD_CLOUD:
    case "WORD_CLOUD":
      return {
        ...baseDTO,
        submissions:
          backendData.submissions?.map(
            (sub: BackendSubmission, index: number) => ({
              id: sub.id || `word-${index}`,
              text: sub.text || "",
              count: sub.count || 1,
            }),
          ) || [],
      };

    case SlideType.OPEN_ENDED:
    case "OPEN_ENDED": {
      const submissions =
        backendData.submissions ||
        backendData.openEndedSubmissions ||
        backendData.responses ||
        [];
      return {
        ...baseDTO,
        openEndedSubmissions: submissions.map(
          (sub: BackendResponse, index: number) => {
            let text = "";
            if (typeof sub.text === "string") {
              text = sub.text;
            } else if (sub.response && typeof sub.response.text === "string") {
              text = sub.response.text;
            } else if (typeof sub.response === "string") {
              text = sub.response;
            }
            return {
              id: sub.id || `open-ended-${Date.now()}-${index}`,
              text,
              participantId: sub.participantId || sub.userId,
              participantName: sub.participantName || "Participante",
              createdAt:
                sub.createdAt || sub.timestamp || new Date().toISOString(),
            };
          },
        ),
      };
    }

    case SlideType.SCALE:
    case "SCALE":
      return {
        ...baseDTO,
        scaleResponses:
          backendData.responses?.map((resp: BackendResponse) => ({
            id: resp.id,
            optionId: resp.optionId || "",
            value: resp.value || 0,
            optionText: resp.optionText,
            participantId: resp.participantId,
            participantName: resp.participantName,
            createdAt: resp.createdAt || new Date().toISOString(),
          })) || [],
      };

    case SlideType.RANKING:
    case "RANKING":
      return {
        ...baseDTO,
        rankings:
          backendData.rankings?.map((item: BackendRanking) => ({
            id: item.id,
            text: item.text,
            averagePosition: item.averagePosition || 0,
            totalVotes: item.totalVotes || 0,
          })) || [],
      };

    case SlideType.FLASHCARD:
    case "FLASHCARD": {
      let flashcardCardsStatsArray: FlashcardCardStatsDTO[] = [];

      if (backendData.flashcards && Array.isArray(backendData.flashcards)) {
        flashcardCardsStatsArray = backendData.flashcards.map(
          (card: BackendFlashcard) => {
            const cardStats = card.stats || {};
            return {
              flashcardId: card.id,
              totalViews: cardStats.totalViews || 0,
              correctAnswers: cardStats.correctAnswers || 0,
              wrongAnswers: cardStats.wrongAnswers || 0,
              reviewCount: cardStats.reviewCount || 0,
              reviewBetterCount: cardStats.reviewBetterCount || 0,
              masteredCount: cardStats.masteredCount || 0,
              accuracy: cardStats.accuracy || 0,
              lastViewed: cardStats.lastViewed || null,
              lastComprehensionLevel: cardStats.lastComprehensionLevel || null,
              averageResponseTime: cardStats.averageResponseTime || null,
              participantData: cardStats.participantData ?? card.participantData,
            };
          },
        );
      } else if (
        backendData.flashcardCardsStats &&
        Array.isArray(backendData.flashcardCardsStats)
      ) {
        flashcardCardsStatsArray = backendData.flashcardCardsStats;
      } else if (
        backendData.stats?.flashcards &&
        Array.isArray(backendData.stats.flashcards)
      ) {
        flashcardCardsStatsArray = backendData.stats.flashcards.map(
          (card: BackendFlashcard) => {
            const cardStats = card.stats || {};
            return {
              flashcardId: card.id,
              totalViews: cardStats.totalViews || 0,
              correctAnswers: cardStats.correctAnswers || 0,
              wrongAnswers: cardStats.wrongAnswers || 0,
              reviewCount: cardStats.reviewCount || 0,
              reviewBetterCount: cardStats.reviewBetterCount || 0,
              masteredCount: cardStats.masteredCount || 0,
              accuracy: cardStats.accuracy || 0,
              lastViewed: cardStats.lastViewed || null,
              lastComprehensionLevel: cardStats.lastComprehensionLevel || null,
              averageResponseTime: cardStats.averageResponseTime || null,
              participantData: cardStats.participantData ?? card.participantData,
            };
          },
        );
      }

      return {
        ...baseDTO,
        totalViews: baseDTO.totalViews,
        flashcardCardsStats: flashcardCardsStatsArray,
        flashcards: flashcardCardsStatsArray,
        participants: backendData.participants,
        participantStats: backendData.participantStats,
      };
    }

    default:
      return baseDTO;
  }
}

export function convertToSlideStats(
  slideId: string,
  slideType: string,
  backendData: BackendData,
  sessionId?: string,
): SlideStats {
  const dto = toSlideStatsDTO(slideId, slideType, backendData);
  const resolvedSessionId =
    sessionId ??
    (typeof (backendData as { sessionId?: unknown }).sessionId === "string"
      ? (backendData as { sessionId: string }).sessionId
      : "");

  const { responses: dtoResponses, ...restDto } = dto;

  return {
    ...restDto,
    submissions: dto.submissions as WordSubmission[],
    openEndedSubmissions: dto.openEndedSubmissions as OpenEndedSubmission[],
    scaleResponses: dto.scaleResponses as ScaleResponseType[],
    flashcardCardsStats: dto.flashcardCardsStats as FlashcardCardStats[],
    flashcards: dto.flashcards as FlashcardCardStats[],
    responses: dtoResponses?.map(
      (r): ParticipantResponse => ({
        ...r,
        sessionId: resolvedSessionId,
        isAnonymous: r.isAnonymous ?? false,
      }),
    ),
  };
}

export function mergeSlideStats(
  existing: SlideStats | null,
  updates: Partial<SlideStats>,
): SlideStats {
  if (!existing) {
    return {
      slideId: updates.slideId || "",
      slideType: updates.slideType || "UNKNOWN",
      totalResponses: updates.totalResponses || 0,
      ...updates,
      lastUpdate: new Date().toISOString(),
    };
  }

  return {
    ...existing,
    ...updates,
    lastUpdate: new Date().toISOString(),
  };
}

export interface SessionParticipant {
  id: string;
  sessionId: string;
  userId?: string | null;
  name: string;
  isAnonymous: boolean;
  joinedAt: string;
  lastActive: string;
  browserToken?: string | null;
  connectionId?: string | null;
}

export interface SessionMetadata {
  totalParticipants: number;
  totalResponses: number;
  duration: number;
  slidesWithResponses: number;
}

export interface SessionData {
  id: string;
  presentationId: string;
  code: string;
  status: SessionStatus;
  currentSlideId?: string | null;
  createdAt: string;
  endedAt?: string | null;
  lastActivityAt: string;
  archivedAt?: string | null;
  expiresAt?: string | null;
  metadata?: SessionMetadata | null;
  isActive: boolean;
  participants?: SessionParticipant[];
}

export const SessionStatus = {
  ACTIVE: "ACTIVE",
  ARCHIVED: "ARCHIVED",
  EXPIRED: "EXPIRED",
  CLOSED: "CLOSED",
} as const;

export type SessionStatus = (typeof SessionStatus)[keyof typeof SessionStatus];

export interface ActiveSession {
  id: string;
  code: string;
  presentationId: string;
  status: SessionStatus;
  currentSlideId: string | null;
  createdAt: string;
  lastActivityAt: string;
  participants: Array<Participant>;
  _count?: {
    participants: number;
  };
}
