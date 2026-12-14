import React, { useMemo, useCallback, useEffect, useRef } from "react";
import type { SessionContextType } from "./SessionContextTypes";
import { useSessionQueries } from "./useSessionQueries";
import { useSessionState } from "./useSessionState";
import { useSessionWebSocket } from "./useSessionWebSocket";
import { useSessionActions, type SessionQueries } from "./useSessionActions";
import type { SessionData, SlideStats } from "../../types/session";
import type { ParticipantResponse } from "../../types/session";
import type { ConnectedParticipantsData } from "../../services/websocketService";
import { SessionContext } from "./useSession";
import { api } from "../../lib/axiosConfig";
import { sessionSyncService } from "../../services/sessionSyncService";

interface SessionProviderProps {
  children: React.ReactNode;
}

export const SessionProvider: React.FC<SessionProviderProps> = ({
  children,
}) => {
  const sessionQueries = useSessionQueries();
  const { state, actions: stateActions } = useSessionState();
  const syncServiceStartedRef = useRef(false);

  const handleStatsUpdate = React.useCallback(
    (data: { slideId: string; stats: SlideStats; type?: string }) => {
      if (stateActions.processStatsUpdate) {
        stateActions.processStatsUpdate(data.slideId, data.stats, data.type);
      }
    },
    [stateActions],
  );

  const handleNewResponse = React.useCallback(
    (data: ParticipantResponse) => {
      if (stateActions.processNewResponse) {
        stateActions.processNewResponse(data);
      }
    },
    [stateActions],
  );

  const handleSessionJoined = React.useCallback(
    (data: SessionData) => {
      if (stateActions.processSessionJoined) {
        stateActions.processSessionJoined(data);
      }
    },
    [stateActions],
  );

  const handleSlideChanged = React.useCallback(
    (data: { sessionId: string; slideId: string; slide?: unknown }) => {
      if (stateActions.processSlideChanged) {
        stateActions.processSlideChanged(data);
      }
    },
    [stateActions],
  );

  const handleConnectedParticipants = React.useCallback(
    (data: ConnectedParticipantsData) => {
      if (stateActions.processConnectedParticipantsUpdate) {
        stateActions.processConnectedParticipantsUpdate(data);
      }
    },
    [stateActions],
  );

  const loadFullSessionData = useCallback(async (sessionId: string) => {
    try {
      stateActions.setIsLoadingSessionData(true);
      const response = await api.get(`/sessions/${sessionId}`);
      const sessionData = response.data;

      stateActions.setSession(sessionData);
      stateActions.setIsSessionActive(sessionData.isActive);
      stateActions.setCurrentSlideId(sessionData.currentSlideId || null);

      if (sessionData.presentation?.slides) {
        for (const slide of sessionData.presentation.slides) {
          try {
            const statsResponse = await api.get(`/sessions/${sessionId}/slides/${slide.id}/stats`);
            if (statsResponse.data) {
              stateActions.processStatsUpdate(slide.id, statsResponse.data, slide.type);
            }
          } catch (statsError) {
            console.error(`Erro ao carregar stats do slide ${slide.id}:`, statsError);
          }
        }
      }

      stateActions.setIsLoadingSessionData(false);
      return sessionData;
    } catch (error) {
      stateActions.setSessionDataError(
        error instanceof Error ? error.message : "Erro ao carregar sessão",
      );
      stateActions.setIsLoadingSessionData(false);
      throw error;
    }
  }, [stateActions]);
  const { websocketActions, websocketState } = useSessionWebSocket({
    session: state.session as SessionData,
    isSessionActive: state.isSessionActive,
    onSessionJoined: handleSessionJoined,
    onStatsUpdated: handleStatsUpdate,
    onNewResponse: handleNewResponse,
    onConnectedParticipantsUpdate: handleConnectedParticipants,
    onSlideChanged: handleSlideChanged,
  });

  useEffect(() => {
    if (state.session?.id && state.isSessionActive && websocketState.isConnected) {
      if (!syncServiceStartedRef.current) {

        sessionSyncService.startSessionSync(
          state.session.id,
          (slideId, stats) => {
            stateActions.processStatsUpdate(slideId, stats, stats.slideType);
          },
          (fullSyncData) => {
            if (fullSyncData.session?.currentSlideId &&
              fullSyncData.session.currentSlideId !== state.currentSlideId) {
              stateActions.setCurrentSlideId(fullSyncData.session.currentSlideId);
            }

            if (fullSyncData.allStats) {
              Object.entries(fullSyncData.allStats).forEach(([slideId, stats]) => {
                stateActions.processStatsUpdate(slideId, stats as SlideStats, (stats as any).slideType);
              });
            }
          }
        );

        syncServiceStartedRef.current = true;
      } else {
        sessionSyncService.updateSessionId(state.session.id);
      }
    } else {
      if (syncServiceStartedRef.current) {
        sessionSyncService.stopSessionSync();
        syncServiceStartedRef.current = false;
      }
    }

    return () => {
      if (syncServiceStartedRef.current) {
        sessionSyncService.stopSessionSync();
        syncServiceStartedRef.current = false;
      }
    };
  }, [state.session?.id, state.isSessionActive, websocketState.isConnected, state.currentSlideId, stateActions]);

  const actions = useSessionActions({
    session: state.session as SessionData,
    isSessionActive: state.isSessionActive,
    isConnected: websocketState.isConnected,
    sessionQueries: sessionQueries as unknown as SessionQueries,
    stateActions,
    websocketActions,
  });

  const wrappedChangeSlide = useCallback(async (slideId: string) => {
    const result = await actions.changeSlide(slideId);
    sessionSyncService.updateCurrentSlide(slideId);
    setTimeout(() => {
      sessionSyncService.requestSlideStats(slideId, true);
    }, 500);
    return result;
  }, [actions]);

  const contextValue = useMemo(
    (): SessionContextType => ({
      session: state.session,
      isSessionActive: state.isSessionActive,
      isConnected: websocketState.isConnected,
      currentSlideId: state.currentSlideId,
      stats: state.stats,
      currentSlideStats: state.currentSlideStats,
      recentResponses: state.allResponses || [],
      slideStats: state.slideStats,
      allResponses: state.allResponses,
      isLoadingSessionData: state.isLoadingSessionData,
      sessionDataError: state.sessionDataError,

      connectedParticipantsData: state.connectedParticipantsData,

      connectionState: websocketState.connectionState,
      lastEvent: websocketState.lastEvent
        ? {
          type: websocketState.lastEvent.type,
          data: websocketState.lastEvent.data as Record<string, unknown>,
        }
        : null,

      startSession: actions.startSession,
      endSession: actions.endSession,
      changeSlide: wrappedChangeSlide, 
      joinSession: actions.joinSession,
      loadSessionById: loadFullSessionData,
      isStartingSession: sessionQueries.isStarting,
      isEndingSession: sessionQueries.isEnding,
      isChangingSlide: sessionQueries.isChangingSlide,

      getSlideStats: stateActions.getSlideStats,
      getRecentResponsesForSlide: stateActions.getRecentResponsesForSlide,
      getAllResponsesForSlide: stateActions.getAllResponsesForSlide,
      getLastResponseForSlide: stateActions.getLastResponseForSlide,
      getResponseCountForSlide: stateActions.getResponseCountForSlide,
      resetSlideStats: stateActions.resetSlideStats,

      getMultipleChoiceStats: stateActions.getMultipleChoiceStats,
      getWordCloudStats: stateActions.getWordCloudStats,
      getOpenEndedStats: stateActions.getOpenEndedStats,
      getScaleStats: stateActions.getScaleStats,
      getRankingStats: stateActions.getRankingStats,
      getQuizStats: stateActions.getQuizStats,
      getFlashcardStats: stateActions.getFlashcardStats,

      markQuestionAnswered: stateActions.markQuestionAnswered,
      addQuizQuestion: stateActions.addQuizQuestion,
      getQuizQuestions: stateActions.getQuizQuestions,
    }),
    [
      state.session,
      state.isSessionActive,
      state.currentSlideId,
      state.stats,
      state.currentSlideStats,
      state.allResponses,
      state.slideStats,
      state.isLoadingSessionData,
      state.sessionDataError,
      state.connectedParticipantsData,
      websocketState,
      actions,
      wrappedChangeSlide,
      sessionQueries,
      stateActions,
      loadFullSessionData,
    ],
  );

  return (
    <SessionContext.Provider value={contextValue}>
      {children}
    </SessionContext.Provider>
  );
};