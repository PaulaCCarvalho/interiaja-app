import type { LucideIcon } from "lucide-react";
import type { SessionStatus } from "./session";
import type { SlideType } from "./slides";

export interface ReportsFiltersInterface {
  dateRange: "all" | "today" | "week" | "month" | "custom";
  startDate?: Date;
  endDate?: Date;
  presentationIds: string[];
  sessionStatus: SessionStatus[];
  slideTypes: SlideType[];
  sortBy: "date" | "participants" | "responses" | "title";
  sortOrder: "asc" | "desc";
}

export interface AggregatedStats {
  totalPresentations: number;
  totalSessions: number;
  totalParticipants: number;
  totalResponses: number;
  averageParticipantsPerSession: number;
  averageResponsesPerSession: number;
  responseRate: number;
  mostActiveHour: number;
  mostActiveDay: string;
  topPresentations: Array<{
    id: string;
    title: string;
    sessions: number;
    participants: number;
    responses: number;
  }>;
  topSlides: Array<{
    id: string;
    type: SlideType;
    question: string;
    responses: number;
    presentationId: string;
    presentationTitle: string;
  }>;
  timelineData: Array<{
    date: string;
    sessions: number;
    participants: number;
    responses: number;
  }>;
  slideTypeDistribution: Array<{
    type: SlideType;
    count: number;
    responses: number;
  }>;
  sessionStatusDistribution: Array<{
    status: SessionStatus;
    count: number;
  }>;
  hourlyActivity: Array<{
    hour: number;
    participants: number;
    responses: number;
  }>;
  dailyActivity: Array<{
    day: string;
    participants: number;
    responses: number;
  }>;
}

export interface ParticipantResponse {
  id: string;
  participantId: string;
  participantName: string;
  isAnonymous: boolean;
  slideId: string;
  slideTitle: string;
  slideType: SlideType;
  question: string;
  response: unknown;
  timestamp: string;
}

export interface SessionWithMetadata {
  id: string;
  code: string;
  presentationId: string;
  presentation?: {
    id: string;
    title: string;
  };
  status: SessionStatus;
  createdAt: string;
  endedAt: string | null;
  lastActivityAt: string;
  participants?: Array<{
    id: string;
    name: string;
    isAnonymous: boolean;
    joinedAt: string;
    lastActive: string;
  }>;
  metadata?: {
    totalResponses: number;
    slidesWithResponses: number;
    duration: number;
    totalParticipants: number;
  };
  _count?: {
    participants: number;
  };
}

export interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
  trend?: "up" | "down" | "neutral";
  color: "blue" | "purple" | "green" | "orange";
}

export interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  suffix?: string;
  description?: string;
  color: "blue" | "green" | "purple" | "orange";
}

export interface BadgeVariant {
  label: string;
  className: string;
  icon?: LucideIcon;
}

export type ViewMode = "overview" | "presentations" | "sessions" | "slides";
export type ChartType = "bar" | "line" | "area" | "pie";
export type ExportFormat = "json" | "csv" | "pdf";
export type ExportType = "all" | "filtered" | "selected";