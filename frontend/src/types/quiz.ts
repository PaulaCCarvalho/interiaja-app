/* eslint-disable @typescript-eslint/no-explicit-any */
import type { BaseSlide } from "./slides";

export interface QuizSubmission {
  sessionId: any;
  id: string;
  question: string;
  text?: string;
  participantId: string;
  participantName: string;
  createdAt: string;
  position?: number;
  isAnswered?: boolean;
  answeredAt?: string;
}
  
export interface QuizSlide extends BaseSlide {
  type: "QUIZ";
  submissions: QuizSubmission[];
  quizQuestions?: QuizSubmission[];
  settings: {
    anonymity?: boolean;
    allowMultipleQuestions?: boolean;
    showParticipantName?: boolean;
    autoAdvance?: boolean;
    maxQuestions?: number;
    autoMarkAnswered?: boolean;
  };
}