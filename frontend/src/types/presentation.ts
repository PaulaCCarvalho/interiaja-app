import type { SlideType } from "./slides";

export interface Presentation {
  id: string;
  title: string;
  createdBy: string;
  isLive: boolean;
  audience: {
    totalParticipants: number;
    activeNow: number;
  };
  slides: SlideType[];
  currentSlideId: string | null;
  participants: Array<{
    id: string;
    name: string;
    joinedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
  settings?: PresentationSettings;
  _count?: {
    participants: number;
    sessions: number;
  };
}

export interface CreatePresentationData {
  title: string;
  settings?: PresentationSettings;
}

export interface UpdatePresentationData {
  id?: string
  title?: string;
  slides?: SlideType[];
  currentSlideId?: string | null;
  settings?: PresentationSettings;
}

export interface PresentationSettings {
  allowAnonymous?: boolean;
  defaultTheme?: string;
  requireName?: boolean;
  maxParticipants?: number;
}