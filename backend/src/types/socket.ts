import type { Socket } from "socket.io";

export interface PresentationSettings {
  allowAnonymous?: boolean;
  requireName?: boolean;
  defaultTheme?: string;
  maxParticipants?: number;
}

export interface SessionWithPresentation {
  id: string;
  code: string;
  isActive: boolean;
  currentSlideId: string | null;
  presentation: {
    id: string;
    title: string;
    settings: PresentationSettings | null;
    slides: any[];
  };
  participants: any[];
}

export interface StudentJoinData {
  sessionCode: string;
  participantName?: string;
  isAnonymous?: boolean;
  browserToken?: string;
  connectionId?: string;
}

export interface StudentResponseData {
  sessionId: string;
  slideId: string;
  participantId: string;
  participantName?: string;
  response: any;
  type: string;
  optionId?: string[];
  responseTime: number;
}

export interface SlideStats {
  totalResponses: number;
  slideType: string;
  [key: string]: any;
}

export interface CustomSocket extends Socket {
  sessionId?: string;
  participantId?: string;
  browserToken?: string;
  connectionId?: string;
  isTeacher?: boolean;
}
