import { CHART_COLORS } from "@/types/textBox";
import type { Presentation } from "../types/presentation";
import {
  DEFAULT_SLIDE_SETTINGS,
  type SlideKind,
  type SlideType,
} from "../types/slides";

export const createNewSlide = (type: SlideKind): SlideType => {
  const baseSlide = {
    id: `slide-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    theme: "default",
    question: "",
    questionFormatting: {
      fontSize: 24,
      fontFamily: "Inter, sans-serif",
      fontWeight: "normal" as const,
      textAlign: "center" as const,
      color: "#000000",
      backgroundColor: "transparent",
    },
  };

  switch (type) {
    case "MULTIPLE_CHOICE":
      return {
        ...baseSlide,
        type: "MULTIPLE_CHOICE",
        options: [
          {
            id: `opt-${Date.now()}`,
            text: "Opção 1",
            votes: 0,
            isCorrect: false,
            color: CHART_COLORS[0],
          },
          {
            id: `opt-${Date.now() + 1}`,
            text: "Opção 2",
            votes: 0,
            isCorrect: false,
            color: CHART_COLORS[1],
          },
        ],
        settings: DEFAULT_SLIDE_SETTINGS.multipleChoice,
        position: 0,
      };

    case "WORD_CLOUD":
      return {
        ...baseSlide,
        type: "WORD_CLOUD",
        question: "",
        submissions: [],
        settings: DEFAULT_SLIDE_SETTINGS.wordCloud,
        position: 0,
      };

    case "SCALE":
      return {
        ...baseSlide,
        type: "SCALE",
        options: [
          {
            id: `opt-${Date.now()}`,
            text: "Instrução 1",
            value: 0,
            color: CHART_COLORS[0],
          },
          {
            id: `opt-${Date.now() + 1}`,
            text: "Instrução 2",
            value: 0,
            color: CHART_COLORS[1],
          },
        ],
        responses: [],
        settings: DEFAULT_SLIDE_SETTINGS.scale,
        position: 0,
      };

    case "OPEN_ENDED":
      return {
        ...baseSlide,
        type: "OPEN_ENDED",
        submissions: [],
        settings: DEFAULT_SLIDE_SETTINGS.openEnded,
        position: 0,
      };

    case "RANKING":
      return {
        ...baseSlide,
        type: "RANKING",
        rankings: [
          { id: `item-${Date.now()}`, text: "Item 1", averagePosition: 0 },
          { id: `item-${Date.now() + 1}`, text: "Item 2", averagePosition: 0 },
        ],
        settings: DEFAULT_SLIDE_SETTINGS.ranking,
        position: 0,
      };

    case "QUIZ":
      return {
        ...baseSlide,
        type: "QUIZ",
        question: "Envie suas perguntas",
        submissions: [],
        settings: {
          anonymity: true,
          allowMultipleQuestions: true,
          showParticipantName: true,
          autoAdvance: true,
          maxQuestions: 0,
        },
        position: 0,
      };

    case "FLASHCARD":
      return {
        ...baseSlide,
        type: "FLASHCARD",
        flashcards: [],
        settings: DEFAULT_SLIDE_SETTINGS.flashcard,
        position: 0,
      };

    default:
      throw new Error(`Tipo de slide não suportado: ${type}`);
  }
};

export const createDefaultPresentation = (
  overrides?: Partial<Presentation>
): Presentation => ({
  id: `pres-${Date.now()}`,
  title: "Nova Apresentação",
  createdBy: "user-1",
  isLive: false,
  audience: {
    totalParticipants: 0,
    activeNow: 0,
  },
  slides: [],
  currentSlideId: null,
  participants: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  settings: {
    allowAnonymous: true,
    defaultTheme: "default",
    requireName: false,
    maxParticipants: 1000,
  },
  ...overrides,
});
