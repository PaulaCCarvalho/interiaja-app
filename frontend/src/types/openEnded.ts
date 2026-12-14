import type { BaseSlide, ViewMode } from "./slides";

export interface OpenEndedSubmission {
  id: string;
  text: string;
  userId?: string;
  participantId?: string; 
  participantName?: string; 
  createdAt?: string;
}

export interface OpenEndedSlide extends BaseSlide {
  type: "OPEN_ENDED";
  submissions: OpenEndedSubmission[];
  settings: {
    anonymity: boolean;
    maxLength: number;
    allowMultipleSubmissions?: boolean;
    minLength?: number;
    required?: boolean;
    description?: string;
    instructions?: string;
  };
}

export interface OpenEndedQuestionProps {
  slide: OpenEndedSlide;
  isParticipant?: boolean;
  onSubmit?: (response: string) => void;
  readOnly?: boolean;
  mode?: ViewMode;
  sessionId?: string;
  presentationId?: string;
  hideResponses?: boolean;
}