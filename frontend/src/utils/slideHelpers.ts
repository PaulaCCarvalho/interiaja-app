import type { MultipleChoiceSlide } from "../types/multipleChoice";
import type { OpenEndedSlide } from "../types/openEnded";
import type { QuizSlide } from "../types/quiz";
import type { ScaleSlide } from "../types/scale";
import type { FlashcardSlide, RankingSlide, SlideType } from "../types/slides";
import type { WordCloudSlide } from "../types/wordCloud";

/**
 * Sanitiza um slide para o modo editor
 * Remove dados de votos/submissões, mantendo apenas a estrutura
 */
export const sanitizeSlideForEditor = (slide: SlideType): SlideType => {
  // MULTIPLE CHOICE
  if (slide.type === "MULTIPLE_CHOICE") {
    const mcSlide = slide as MultipleChoiceSlide;
    return {
      ...mcSlide,
      options: mcSlide.options.map(opt => ({
        ...opt,
        votes: 0, // Zera os votos
      })),
    } as SlideType;
  }

  // WORD CLOUD
  if (slide.type === "WORD_CLOUD") {
    const wcSlide = slide as WordCloudSlide;
    return {
      ...wcSlide,
      submissions: [], // Remove submissões
      settings: {
        ...wcSlide.settings,
        showResults: false, // Garante que os resultados não sejam mostrados por padrão
      },
    } as SlideType;
  }

  // OPEN ENDED
  if (slide.type === "OPEN_ENDED") {
    const oeSlide = slide as OpenEndedSlide;
    return {
      ...oeSlide,
      submissions: [], // Remove submissões
    } as SlideType;
  }

  // SCALE
  if (slide.type === "SCALE") {
    const scaleSlide = slide as ScaleSlide;
    return {
      ...scaleSlide,
      responses: [], // Remove respostas
    } as SlideType;
  }

  // RANKING
  if (slide.type === "RANKING") {
    const rankingSlide = slide as RankingSlide;
    return {
      ...rankingSlide,
      rankings: rankingSlide.rankings.map(item => ({
        ...item,
        averagePosition: 0, // Zera posição média
        totalVotes: 0, // Zera votos totais
      })),
    } as SlideType;
  }

  // QUIZ
  if (slide.type === "QUIZ") {
    const quizSlide = slide as QuizSlide;
    return {
      ...quizSlide,
      submissions: [], // Remove submissões
    } as SlideType;
  }

  // FLASHCARD
  if (slide.type === "FLASHCARD") {
    const flashcardSlide = slide as FlashcardSlide;
    return {
      ...flashcardSlide,
      flashcards: flashcardSlide.flashcards.map(card => ({
        ...card,
        stats: {
          totalViews: 0,
          correctAnswers: 0,
          wrongAnswers: 0,
          reviewCount: 0,
          reviewBetterCount: 0,
          masteredCount: 0,
          accuracy: 0,
          lastViewed: null,
          lastComprehensionLevel: null,
          averageResponseTime: null,
        },
      })),
    } as unknown as SlideType;
  }

  return slide;
};

/**
 * Sanitiza uma apresentação completa para o modo editor
 */
export const sanitizePresentationForEditor = <T extends { slides: SlideType[] }>(
  presentation: T
): T => {
  return {
    ...presentation,
    slides: presentation.slides.map(sanitizeSlideForEditor),
  };
};