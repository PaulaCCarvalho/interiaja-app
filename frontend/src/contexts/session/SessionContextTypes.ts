import type { SessionData } from "react-router-dom";
import type { QuizSubmission } from "../../types/quiz";
import type {
  FlashcardStats,
  MultipleChoiceStats,
  OpenEndedStats,
  ParticipantResponse,
  QuizStats,
  RankingStats,
  ScaleStats,
  SessionStats,
  SlideStats,
  WordCloudStats,
} from "../../types/session";
import { ConnectedParticipantsData } from "@/services/websocketService";

export interface WebSocketEventData {
  type: string;
  data: Record<string, unknown>;
}

export interface WebSocketState {
  isConnected: boolean;
  connectionState: string;
  socketId?: string;
  lastEvent: WebSocketEventData | null;
}

export interface SessionContextType {
  session: SessionData | null;
  isSessionActive: boolean;
  isConnected: boolean;
  currentSlideId: string | null;
  stats: SessionStats;
  currentSlideStats: SlideStats | null;
  recentResponses: ParticipantResponse[];

  slideStats?: Record<string, SlideStats>;
  allResponses?: ParticipantResponse[];

  startSession: (presentationId: string) => Promise<SessionData>;
  endSession: () => Promise<void>;
  changeSlide: (slideId: string) => Promise<void>;
  joinSession: (sessionId: string) => void;

  isStartingSession: boolean;
  isEndingSession: boolean;
  isChangingSlide: boolean;

  connectionState: string;
  lastEvent: WebSocketEventData | null;

  getSlideStats: (slideId: string) => SlideStats | null;
  getRecentResponsesForSlide: (slideId: string) => ParticipantResponse[];
  getAllResponsesForSlide: (slideId: string) => ParticipantResponse[];
  resetSlideStats: (slideId: string) => void;
  getLastResponseForSlide: (slideId: string) => ParticipantResponse | null;
  getResponseCountForSlide: (slideId: string) => number;

  getMultipleChoiceStats?: (slideId: string) => MultipleChoiceStats | null;
  getWordCloudStats?: (slideId: string) => WordCloudStats | null;
  getOpenEndedStats?: (slideId: string) => OpenEndedStats | null;
  getScaleStats?: (slideId: string) => ScaleStats | null;
  getRankingStats?: (slideId: string) => RankingStats | null;
  getQuizStats?: (slideId: string) => QuizStats | null;
  getFlashcardStats?: (slideId: string) => FlashcardStats | null;

  markQuestionAnswered: (slideId: string, questionId: string) => void;
  addQuizQuestion: (slideId: string, question: QuizSubmission) => void;
  getQuizQuestions: (slideId: string) => QuizSubmission[];

  isLoadingSessionData: boolean;
  sessionDataError: string | null;
  loadSessionById: (sessionId: string) => Promise<SessionData>;
  connectedParticipantsData: ConnectedParticipantsData| null;
}
