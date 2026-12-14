import type { MultipleChoiceSlide } from "./multipleChoice";
import type { OpenEndedSlide } from "./openEnded";
import type { QuizSlide } from "./quiz";
import type { ScaleSlide } from "./scale";
import { CHART_COLORS, type TextFormatting } from "./textBox";
import { SpiralLayout, type WordCloudSlide } from "./wordCloud";

/**
 * Base interface para todos os slides
 */
export interface BaseSlide {
  id: string;
  theme: string;
  question: string;
  questionFormatting: TextFormatting;
  position: number;
  deletedAt?: string | null;
}

/**
 * Interface para participantes
 */
export interface Participant {
  id: string;
  name: string;
  joinedAt: string;
}

/**
 * Slide de ranking/classificação
 */
export interface RankingSlide extends BaseSlide {
  type: "RANKING";
  rankings: Array<{
    id: string;
    text: string;
    averagePosition: number;
    totalVotes?: number;
  }>;
  settings?: {
    maxItemsToRank?: number;
    showAveragePosition?: boolean;
  };
}

/**
 * Slide de flashcard
 */
export interface FlashcardSlide extends BaseSlide {
  type: "FLASHCARD";
  flashcards: Array<{
    position: unknown;
    id: string;
    front: string;
    back: string;
    stats?: {
      totalViews: number;
      correctAnswers: number;
      wrongAnswers: number;
      lastViewed?: string;
      lastComprehensionLevel?: "REVIEW" | "REVIEW_BETTER" | "MASTERED";
      averageResponseTime?: number;
    };
  }>;
  settings?: {
    showFirst?: "front" | "back";
    autoFlip?: boolean;
    flipDelay?: number;
    showStats?: boolean;
  };
}

/**
 * Union type de todos os slides disponíveis
 */
export type SlideType =
  | MultipleChoiceSlide
  | WordCloudSlide
  | ScaleSlide
  | OpenEndedSlide
  | RankingSlide
  | QuizSlide
  | FlashcardSlide;

export const SlideType = {
  MULTIPLE_CHOICE: "MULTIPLE_CHOICE",
  WORD_CLOUD: "WORD_CLOUD",
  SCALE: "SCALE",
  OPEN_ENDED: "OPEN_ENDED",
  RANKING: "RANKING",
  QUIZ: "QUIZ",
  FLASHCARD: "FLASHCARD"
} as const;

/**
 * Tipos de slide disponíveis
 */
export type SlideKind = typeof SlideType[keyof typeof SlideType];

/**
 * Verifica se o slide é do tipo múltipla escolha
 */
export function isMultipleChoiceSlide(
  slide: SlideType
): slide is MultipleChoiceSlide {
  return slide.type === SlideType.MULTIPLE_CHOICE;
}

/**
 * Verifica se o slide é do tipo nuvem de palavras
 */
export function isWordCloudSlide(slide: SlideType): slide is WordCloudSlide {
  return slide.type === SlideType.WORD_CLOUD;
}

/**
 * Verifica se o slide é do tipo escala
 */
export function isScaleSlide(slide: SlideType): slide is ScaleSlide {
  return slide.type === SlideType.SCALE;
}

/**
 * Verifica se o slide é do tipo resposta aberta
 */
export function isOpenEndedSlide(slide: SlideType): slide is OpenEndedSlide {
  return slide.type === SlideType.OPEN_ENDED;
}

/**
 * Verifica se o slide é do tipo ranking
 */
export function isRankingSlide(slide: SlideType): slide is RankingSlide {
  return slide.type === SlideType.RANKING;
}

/**
 * Verifica se o slide é do tipo quiz
 */
export function isQuizSlide(slide: SlideType): slide is QuizSlide {
  return slide.type === SlideType.QUIZ;
}

/**
 * Verifica se o slide é do tipo flashcard
 */
export function isFlashcardSlide(slide: SlideType): slide is FlashcardSlide {
  return slide.type === SlideType.FLASHCARD;
}

/**
 * Configurações padrão para diferentes tipos de slide
 */
export const DEFAULT_SLIDE_SETTINGS = {
  multipleChoice: {
    maxVotes: 1,
    showResults: true,
    randomizeOptions: false,
    layout: "bars" as const,
    showAsPercentage: false,
    allowMultipleSelections: false,
    selectionsPerParticipant: 2,
  },
  wordCloud: {
    maxSubmissions: 0,
    maxDisplayWords: 1000,
    language: "pt-BR",
    spiral: SpiralLayout.ARCHIMEDEAN,
    rotation: "random" as const,
    fontSizes: [32, 120] as [number, number],
    colors: CHART_COLORS,
    caseSensitive: false,
  },
  scale: {
    showAverage: true,
    showDistribution: true,
    maxOptions: 8,
    scaleRange: {
      min: 1,
      max: 4,
      minLabel: "Discordo fortemente",
      maxLabel: "Concordo fortemente",
    },
  },
  openEnded: {
    anonymity: true,
    maxLength: 200,
    allowMultipleSubmissions: false,
    minLength: 0,
    required: false,
    description: "",
    instructions: "",
  },
  ranking: {
    maxItemsToRank: 10,
    showAveragePosition: true,
  },
  quiz: {
    showLeaderboard: true,
    pointsPerCorrectAnswer: 100,
    timeLimit: 30,
  },
  flashcard: {
    showFirst: "front" as const,
    autoFlip: false,
    flipDelay: 3000,
    showStats: false,
  },
};

/**
 * Temas disponíveis para slides
 */
export const AVAILABLE_THEMES = [
  "default",
  "modern",
  "minimal",
  "colorful",
  "professional",
  "dark",
] as const;

export type Theme = (typeof AVAILABLE_THEMES)[number];

/**
 * Tipos de visualizações permitidas
 */

export const ViewMode = {
  EDITOR: "EDITOR_VIEW_MODE",
  PRESENTER: "PRESENTER_VIEW_MODE",
  STATS_VIEWER: "STATS_VIEWER_MODE",
  PARTICIPANT_MODE: "PARTICIPANT_MODE"
}

export type ViewMode = typeof ViewMode[keyof typeof ViewMode];
