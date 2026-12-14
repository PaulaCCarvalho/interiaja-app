import { useCallback, useEffect, useRef } from "react";
import type { SessionData, SessionStats } from "../../types/session";

export interface SessionQueries {
  startSessionMutation: (presentationId: string) => Promise<SessionData>;
  endSessionMutation: (
    sessionId: string,
  ) => Promise<{ success: boolean; message?: string }>;
  changeSlideMutation: (params: {
    sessionId: string;
    slideId: string;
  }) => Promise<SessionData>;
  isStarting?: boolean;
  isEnding?: boolean;
  isChangingSlide?: boolean;
}

interface StateActions {
  setSession: (session: SessionData | null) => void;
  setIsSessionActive: (isActive: boolean) => void;
  setCurrentSlideId: (slideId: string | null) => void;
  setStats: (stats: SessionStats) => void;
  setIsLoadingSessionData: (isLoading: boolean) => void;
  setSessionDataError: (error: string | null) => void;
  resetSessionState: () => void;
}

interface WebSocketActions {
  teacherJoinSession: (sessionId: string) => void;
  changeSlide: (sessionId: string, slideId: string) => void;
  endSession: (sessionId: string) => void;
}

interface UseSessionActionsProps {
  session: SessionData | null;
  isSessionActive: boolean;
  isConnected: boolean;
  sessionQueries: SessionQueries;
  stateActions: StateActions;
  websocketActions: WebSocketActions;
}

interface SessionActions {
  startSession: (presentationId: string) => Promise<SessionData>;
  endSession: () => Promise<void>;
  changeSlide: (slideId: string) => Promise<void>;
  joinSession: (sessionId: string) => void;
}

export const useSessionActions = ({
  session,
  isSessionActive,
  isConnected,
  sessionQueries,
  stateActions,
  websocketActions,
}: UseSessionActionsProps): SessionActions => {
  const sessionRef = useRef<SessionData | null>(session);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const startSession = useCallback(
    async (presentationId: string): Promise<SessionData> => {
      stateActions.resetSessionState();

      const newSession =
        await sessionQueries.startSessionMutation(presentationId);

      if (!newSession) {
        throw new Error("Não foi possível criar a sessão");
      }
      stateActions.setSession(newSession);
      stateActions.setIsSessionActive(true);
      stateActions.setCurrentSlideId(newSession.currentSlideId || null);
      stateActions.setSessionDataError(null);
      stateActions.setStats({
        totalParticipants: 0,
        totalResponses: 0,
        activeParticipants: 0,
        lastActivity: new Date().toISOString(),
      });

      if (isConnected) {
        websocketActions.teacherJoinSession(newSession.id);
      }

      return newSession;
    },
    [sessionQueries, stateActions, websocketActions, isConnected],
  );

  const endSession = useCallback(async (): Promise<void> => {
    if (!sessionRef.current?.id) return;

    const result = await sessionQueries.endSessionMutation(sessionRef.current.id);

    if (result.success) {
      websocketActions.endSession(sessionRef.current.id);
      stateActions.resetSessionState();
    } else {
      throw new Error(result.message || "Erro ao encerrar sessão");
    }
  }, [sessionQueries, stateActions, websocketActions]);

  const changeSlide = useCallback(
    async (slideId: string): Promise<void> => {
      const currentSession = sessionRef.current;
      if (!currentSession?.id || !isSessionActive) {
        return;
      }

      const previousSlideId = currentSession.currentSlideId;

      stateActions.setSession({
        ...currentSession,
        currentSlideId: slideId,
      } as typeof currentSession);
      stateActions.setCurrentSlideId(slideId);
      websocketActions.changeSlide(currentSession.id, slideId);

      try {
        const updatedSession = await sessionQueries.changeSlideMutation({
          sessionId: currentSession.id,
          slideId,
        });

        stateActions.setSession(updatedSession);
      } catch (error) {
        console.error("Erro ao trocar slide:", error);
        stateActions.setCurrentSlideId(previousSlideId || null);
        throw error;
      }
    },
    [isSessionActive, sessionQueries, stateActions, websocketActions],
  );

  const joinSession = useCallback(
    (sessionId: string): void => {
      stateActions.setIsLoadingSessionData(true);
      stateActions.setSessionDataError(null);
      websocketActions.teacherJoinSession(sessionId);
    },
    [stateActions, websocketActions],
  );

  return {
    startSession,
    endSession,
    changeSlide,
    joinSession,
  };
};
