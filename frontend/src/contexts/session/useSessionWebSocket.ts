import { useCallback } from "react";
import { useWebSocket } from "../../hooks/useWebSocket";
import type {
  ParticipantResponse,
  SessionData,
  SlideStats,
} from "../../types/session";
import {
  ConnectedParticipantsData,
  type SlideChangedData,
} from "@/services/websocketService";

export interface UseSessionWebSocketProps {
  session: SessionData | null;
  isSessionActive: boolean;
  onSessionJoined: (data: SessionData) => void;
  onStatsUpdated: (data: { slideId: string; stats: SlideStats; type?: string }) => void;
  onNewResponse: (data: ParticipantResponse) => void;
  onConnectedParticipantsUpdate?: (data: ConnectedParticipantsData) => void;
  onSlideChanged: (data: SlideChangedData) => void;
}

export interface WebSocketActions {
  teacherJoinSession: (sessionId: string) => void;
  changeSlide: (sessionId: string, slideId: string) => void;
  endSession: (sessionId: string) => void;
  studentJoinSession: (
    sessionCode: string,
    participantName: string,
    browserToken?: string,
    connectionId?: string,
  ) => void;
  submitResponse: (data: {
    sessionId: string;
    slideId: string;
    participantId: string;
    participantName?: string;
    response: unknown;
    type: string;
  }) => void;
  disconnect: () => void;
}

export interface WebSocketState {
  isConnected: boolean;
  connectionState: string;
  socketId?: string;
  lastEvent: { type: string; data: unknown } | null;
}

export const useSessionWebSocket = (
  props: UseSessionWebSocketProps,
): { websocketActions: WebSocketActions; websocketState: WebSocketState } => {
  const {
    onSessionJoined,
    onStatsUpdated,
    onNewResponse,
    onConnectedParticipantsUpdate,
    onSlideChanged,
  } = props;

  const handleSessionJoined = useCallback(
    (data: unknown) => {
      const sessionData = data as SessionData;
      onSessionJoined(sessionData);
    },
    [onSessionJoined],
  );

  const handleStatsUpdated = useCallback(
    (data: unknown) => {
      const statsData = data as { slideId: string; stats: SlideStats; type?: string };
      onStatsUpdated(statsData);
    },
    [onStatsUpdated],
  );

  const handleNewResponse = useCallback(
    (data: unknown) => {
      const responseData = data as ParticipantResponse;
      onNewResponse(responseData);
    },
    [onNewResponse],
  );

  const handleConnectedParticipantsUpdate = useCallback(
    (data: unknown) => {
      onConnectedParticipantsUpdate?.(data as ConnectedParticipantsData);
    },
    [onConnectedParticipantsUpdate],
  );

  const handleSlideChanged = useCallback(
    (data: unknown) => {
      const slideChangedData = data as SlideChangedData;
      onSlideChanged(slideChangedData);
    },
    [onSlideChanged],
  );

  const {
    teacherJoinSession,
    changeSlide,
    endSession,
    studentJoinSession,
    submitResponse,
    disconnect,
    isConnected,
    connectionState,
    socketId,
    lastEvent,
  } = useWebSocket({
    onSessionJoined: handleSessionJoined,
    onStatsUpdated: handleStatsUpdated,
    onNewResponse: handleNewResponse,
    onConnectedParticipantsUpdate: handleConnectedParticipantsUpdate,
    onSlideChanged: handleSlideChanged,
    onStudentJoined: useCallback(() => {}, []),
    onStudentLeft: useCallback(() => {}, []),
    onSessionEnded: useCallback(() => {}, []),
    onConnect: useCallback(() => {}, []),
    onDisconnect: useCallback(() => {}, []),
    onError: useCallback((error: unknown) => {
      console.error("WebSocket error:", error);
    }, []),
  });

  const websocketActions: WebSocketActions = {
    teacherJoinSession,
    changeSlide,
    endSession,
    studentJoinSession,
    submitResponse,
    disconnect,
  };

  const websocketState: WebSocketState = {
    isConnected,
    connectionState,
    socketId,
    lastEvent,
  };

  return {
    websocketActions,
    websocketState,
  };
};