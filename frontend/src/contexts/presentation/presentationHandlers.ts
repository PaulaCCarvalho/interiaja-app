/* eslint-disable @typescript-eslint/no-explicit-any */
import { isFlashcardSlide, isMultipleChoiceSlide, isOpenEndedSlide, isQuizSlide, isRankingSlide, isScaleSlide, isWordCloudSlide, SlideType } from "../../types/slides";

export const updateSlideWithNewResponse = (
  slide: SlideType,
  responseData: any
): SlideType => {
  try {
    // Multiple Choice
    if (isMultipleChoiceSlide(slide) && responseData.type === SlideType.MULTIPLE_CHOICE) {
      const optionId = responseData.response?.optionId;
      
      if (optionId) {
        return {
          ...slide,
          options: slide.options.map((option) =>
            option.id === optionId
              ? {
                  ...option,
                  votes: (option.votes || 0) + 1,
                  isCorrect: option.isCorrect ?? false,
                }
              : {
                  ...option,
                  isCorrect: option.isCorrect ?? false,
                }
          ),
        };
      }
      
      return {
        ...slide,
        options: slide.options.map((option) => ({
          ...option,
          isCorrect: option.isCorrect ?? false,
        })),
      };
    }

    // Quiz
    if (isQuizSlide(slide) && responseData.type === SlideType.QUIZ) {
      const questionText = responseData.response?.question || responseData.response?.text;
      
      if (questionText) {
        const newQuestion = {
          sessionId: responseData.sessionId ?? "",
          id: `q-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          question: questionText,
          participantId: responseData.participantId,
          participantName: responseData.participantName || "Participante Anônimo",
          createdAt: new Date().toISOString(),
          isAnswered: false,
        };

        return {
          ...slide,
          submissions: [...(slide.submissions || []), newQuestion],
        };
      }
      return slide;
    }

    // Open Ended
    if (isOpenEndedSlide(slide) && responseData.type === SlideType.OPEN_ENDED) {
      const text = responseData.response?.text;
      
      if (text) {
        const newSubmission = {
          id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          text,
          userId: responseData.participantId,
          participantName: responseData.participantName,
          createdAt: new Date().toISOString(),
        };
        
        return {
          ...slide,
          submissions: [...(slide.submissions || []), newSubmission],
        };
      }
      return slide;
    }

    // Word Cloud
    if (isWordCloudSlide(slide) && responseData.type === SlideType.WORD_CLOUD) {
      const text = responseData.response?.text;
      
      if (text) {
        const newSubmission = {
          id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          text,
          userId: responseData.participantId,
          participantName: responseData.participantName,
          count: 1,
          createdAt: new Date().toISOString(),
        };
        
        return {
          ...slide,
          submissions: [...(slide.submissions || []), newSubmission],
        };
      }
      return slide;
    }

    // Scale
    if (isScaleSlide(slide) && responseData.type === SlideType.SCALE) {
      const { optionId, value } = responseData.response || {};
      
      if (optionId && value !== undefined) {
        const newResponse = {
          id: `resp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          userId: responseData.participantId,
          optionId,
          value,
          createdAt: new Date().toISOString(),
        };
        
        return {
          ...slide,
          responses: [...(slide.responses || []), newResponse],
        };
      }
      return slide;
    }

    // Ranking
    if (isRankingSlide(slide) && responseData.type === SlideType.RANKING) {
      const rankings = responseData.response?.rankings;
      
      if (rankings) {
        const updatedRankings = slide.rankings.map((item) => {
          const rankingForItem = rankings.find((r: any) => r.itemId === item.id);
          
          if (rankingForItem) {
            const currentTotalVotes = item.totalVotes || 0;
            const currentTotalPosition = (item.averagePosition || 0) * currentTotalVotes;
            const newTotalVotes = currentTotalVotes + 1;
            const newTotalPosition = currentTotalPosition + rankingForItem.position;
            const newAveragePosition = newTotalPosition / newTotalVotes;

            return {
              ...item,
              averagePosition: newAveragePosition,
              totalVotes: newTotalVotes,
            };
          }
          return item;
        });

        return {
          ...slide,
          rankings: updatedRankings,
        };
      }
      return slide;
    }

    // Flashcard (se necessário)
    if (isFlashcardSlide(slide) && responseData.type === SlideType.FLASHCARD) {
      // Implementar lógica para flashcards se necessário
      return slide;
    }

    return slide;
    
  } catch (error) {
    console.error("Erro ao atualizar slide com nova resposta:", error);
    return slide;
  }
};

export const updateSlideWithStats = (
  slide: SlideType,
  stats: Partial<Omit<SlideType, "type" | "id">> // Não permitir alterar type e id
): SlideType => {
  // Caller must pass stats compatible with the slide; merge would otherwise widen settings to a union
  return { ...slide, ...stats } as SlideType;
};