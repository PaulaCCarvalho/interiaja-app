import type { SlideKind } from "./slides";

export type ComprehensionLevel = "REVIEW" | "REVIEW_BETTER" | "MASTERED";

export interface ParticipantInfo {
  id: string;
  name: string;
  isAnonymous: boolean;
}

export interface BaseResponse {
  id: string;
  participantId: string;
  participantName: string;
  isAnonymous: boolean;
  slideId: string;
  slideType: SlideKind; 
  question: string;
  timestamp: string;
}

export interface MultipleChoiceResponse extends BaseResponse {
  slideType: "MULTIPLE_CHOICE";
  response: {
    type: "submission" | "vote";
    optionId?: string | string[];
    option?: {
      id: string;
      text: string;
    };
    text?: string;
    value?: number;
  };
}

export interface QuizResponse extends BaseResponse {
  slideType: "QUIZ";
  response: {
    type: "submission";
    text: string;
    isAnswered?: boolean;
    position?: number;
  };
}

export interface WordCloudResponse extends BaseResponse {
  slideType: "WORD_CLOUD";
  response: {
    type: "submission";
    text: string;
  };
}

export interface OpenEndedResponse extends BaseResponse {
  slideType: "OPEN_ENDED";
  response: {
    type: "submission";
    text: string;
  };
}

export interface ScaleResponse extends BaseResponse {
  slideType: "SCALE";
  response: {
    type: "scale";
    optionId: string;
    option: {
      id: string;
      text: string;
    };
    value: number;
  };
}

export interface RankingResponse extends BaseResponse {
  slideType: "RANKING";
  response: {
    type: "ranking";
    rankings: Array<{
      itemId: string;
      item: {
        id: string;
        text: string;
      };
      position: number;
    }>;
  };
}

export interface FlashcardResponse extends BaseResponse {
  slideType: "FLASHCARD";
  response: {
    type: "flashcard";
    flashcardId: string;
    flashcard: {
      id: string;
      front: string;
      back: string;
    };
    comprehensionLevel: ComprehensionLevel;
    responseTime?: number;
  };
}

export type ParticipantResponse = 
  | MultipleChoiceResponse
  | QuizResponse
  | WordCloudResponse
  | OpenEndedResponse
  | ScaleResponse
  | RankingResponse
  | FlashcardResponse;

export function isFlashcardResponse(response: ParticipantResponse): response is FlashcardResponse {
  return response.slideType === "FLASHCARD";
}

export function isScaleResponse(response: ParticipantResponse): response is ScaleResponse {
  return response.slideType === "SCALE";
}

export function isRankingResponse(response: ParticipantResponse): response is RankingResponse {
  return response.slideType === "RANKING";
}

export function isMultipleChoiceResponse(response: ParticipantResponse): response is MultipleChoiceResponse {
  return response.slideType === "MULTIPLE_CHOICE";
}

export function isQuizResponse(response: ParticipantResponse): response is QuizResponse {
  return response.slideType === "QUIZ";
}

export function isWordCloudResponse(response: ParticipantResponse): response is WordCloudResponse {
  return response.slideType === "WORD_CLOUD";
}

export function isOpenEndedResponse(response: ParticipantResponse): response is OpenEndedResponse {
  return response.slideType === "OPEN_ENDED";
}

export interface GroupedFlashcardResponse {
  flashcardId: string;
  flashcardFront: string;
  flashcardBack: string;
  responses: Array<{
    participantId: string;
    participantName: string;
    isAnonymous: boolean;
    comprehensionLevel: ComprehensionLevel;
    responseTime?: number;
    timestamp: string;
  }>;
}

export interface GroupedParticipantRanking {
  participantId: string;
  participantName: string;
  isAnonymous: boolean;
  rankings: Array<{
    itemId: string;
    itemText: string;
    position: number;
  }>;
  timestamp: string;
}

export interface GroupedParticipantScale {
  participantId: string;
  participantName: string;
  isAnonymous: boolean;
  responses: Array<{
    optionId: string;
    optionText: string;
    value: number;
    timestamp: string;
  }>;
}