/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useCallback, useState, useRef } from "react";
import {
  ConnectedParticipantsData,
  websocketService,
  type BaseEventData,
  type EventCallback,
  type ParticipantData,
  type QuizQuestionData,
  type SessionJoinedData,
  type SessionStatusData,
  type SlideChangedData,
  type StatsUpdatedData,
  type StudentResponseData,
  type WebSocketEventHandlers,
  type SubmitResponseData as WsSubmitResponseData,
} from "../services/websocketService";

interface UseWebSocketReturn {
  teacherJoinSession: (sessionId: string) => void;
  changeSlide: (sessionId: string, slideId: string) => void;
  endSession: (sessionId: string) => void;
  studentJoinSession: (
    sessionCode: string,
    participantName: string,
    browserToken?: string,
    connectionId?: string,
  ) => void;
  submitResponse: (data: WsSubmitResponseData) => void;
  markQuizAnswered: (data: {
    sessionId: string;
    slideId: string;
    questionId: string;
  }) => void;
  getNextQuizQuestion: (data: { sessionId: string; slideId: string }) => void;
  getAllQuizQuestions: (data: { sessionId: string; slideId: string }) => void;
  disconnect: () => void;
  emit: (event: string, data: unknown) => void;

  isConnected: boolean;
  connectionState: string;
  socketId?: string;
  lastEvent: { type: string; data: unknown } | null;

  websocketService: typeof websocketService;
}

export const useWebSocket = (
  handlers: WebSocketEventHandlers = {},
): UseWebSocketReturn => {
  const [isConnected, setIsConnected] = useState(
    websocketService.isConnected(),
  );
  const [lastEvent, setLastEvent] = useState<{
    type: string;
    data: unknown;
  } | null>(null);

  const handlersRef = useRef(handlers);
  const currentSlideIdRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const isTeacherRef = useRef(false);
  const participantMetaRef = useRef({
    participantId: undefined as string | undefined,
    participantName: undefined as string | undefined,
    browserToken: undefined as string | undefined,
    connectionId: undefined as string | undefined,
  });

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const handleConnect = useCallback(() => {
    setIsConnected(true);
    setLastEvent({ type: "connect", data: {} });
    handlersRef.current.onConnect?.();
  }, []);

  const handleDisconnect = useCallback((data: { reason: string }) => {
    setIsConnected(false);
    setLastEvent({ type: "disconnect", data });
    handlersRef.current.onDisconnect?.(data);
  }, []);

  const handleError = useCallback((error: Error) => {
    console.error("Erro WebSocket no useWebSocket:", error);
    setLastEvent({ type: "error", data: error });
    handlersRef.current.onError?.(error);
  }, []);

  const handleConnectedParticipantsUpdate = useCallback(
    (data: ConnectedParticipantsData) => {
      setLastEvent({ type: "connected_participants_update", data });
      handlersRef.current.onConnectedParticipantsUpdate?.(data);
    },
    [],
  );

  const handleSessionJoined = useCallback((data: SessionJoinedData) => {
    setLastEvent({ type: "session_joined", data });
    if (data.session?.id) {
      sessionIdRef.current = data.session.id;
    }
    handlersRef.current.onSessionJoined?.(data);
  }, []);

  const handleSlideChanged = useCallback((data: SlideChangedData) => {
    setLastEvent({ type: "slide_changed", data });
    if (data.sessionId) {
      sessionIdRef.current = data.sessionId;
    }
    currentSlideIdRef.current = data.slideId;
    handlersRef.current.onSlideChanged?.(data);
  }, []);

  const handleNewResponse = useCallback((data: StudentResponseData) => {
    setLastEvent({ type: "student_response", data });
    handlersRef.current.onNewResponse?.(data);
    if (handlersRef.current.onStudentResponseReceived) {
      handlersRef.current.onStudentResponseReceived(data);
    }
  }, []);

  const handleStatsUpdated = useCallback((data: StatsUpdatedData) => {
    setLastEvent({ type: "stats_updated", data });
    handlersRef.current.onStatsUpdated?.(data);
  }, []);

  const handleStudentJoined = useCallback((data: ParticipantData) => {
    setLastEvent({ type: "student_joined", data });
    handlersRef.current.onStudentJoined?.(data);
  }, []);

  const handleStudentLeft = useCallback((data: ParticipantData) => {
    setLastEvent({ type: "student_left", data });
    handlersRef.current.onStudentLeft?.(data);
  }, []);

  const handleSessionEnded = useCallback((data: SessionStatusData) => {
    setLastEvent({ type: "session_ended", data });
    sessionIdRef.current = data.sessionId || sessionIdRef.current;
    handlersRef.current.onSessionEnded?.(data);
  }, []);

  const handleSessionNotFound = useCallback((data: SessionStatusData) => {
    setLastEvent({ type: "session_not_found", data });
    sessionIdRef.current = data.sessionId || sessionIdRef.current;
    handlersRef.current.onSessionNotFound?.(data);
  }, []);

  const handleSessionInactive = useCallback((data: SessionStatusData) => {
    setLastEvent({ type: "session_inactive", data });
    sessionIdRef.current = data.sessionId || sessionIdRef.current;
    handlersRef.current.onSessionInactive?.(data);
  }, []);

  const handleSessionStats = useCallback((data: StatsUpdatedData) => {
    setLastEvent({ type: "session_stats", data });
    handlersRef.current.onSessionStats?.(data);
  }, []);

  const handleTeacherJoined = useCallback((data: BaseEventData) => {
    setLastEvent({ type: "teacher_joined", data });
    handlersRef.current.onTeacherJoined?.(data);
  }, []);

  const handleStudentJoinedSuccess = useCallback((data: { sessionId: string; participantId: string; participantName: string }) => {
    setLastEvent({ type: "student_joined_success", data });
    sessionIdRef.current = data.sessionId;
    isTeacherRef.current = false;
    participantMetaRef.current.participantId = data.participantId;
    participantMetaRef.current.participantName = data.participantName;
  }, []);

  const handleQuizQuestionAnswered = useCallback((data: QuizQuestionData) => {
    setLastEvent({ type: "quiz_question_answered", data });
    handlersRef.current.onQuizQuestionAnswered?.(data);
  }, []);

  const handleQuizQuestionStatusUpdated = useCallback(
    (data: StatsUpdatedData) => {
      setLastEvent({ type: "quiz_question_status_updated", data });
      handlersRef.current.onQuizQuestionStatusUpdated?.(data);
    },
    [],
  );

  const handleNextQuizQuestion = useCallback((data: QuizQuestionData) => {
    setLastEvent({ type: "next_quiz_question", data });
    handlersRef.current.onNextQuizQuestion?.(data);
  }, []);

  const handleAllQuizQuestions = useCallback(
    (data: { questions: QuizQuestionData[] }) => {
      setLastEvent({ type: "all_quiz_questions", data });
      handlersRef.current.onAllQuizQuestions?.(data);
    },
    [],
  );

  useEffect(() => {
    const subscriptions: Array<{
      event: string;
      handler: EventCallback;
    }> = [
      { event: "connect", handler: handleConnect as EventCallback },
      { event: "disconnect", handler: handleDisconnect as EventCallback },
      { event: "error", handler: handleError as EventCallback },
      { event: "connected_participants_update", handler: handleConnectedParticipantsUpdate as EventCallback },
      { event: "session_joined", handler: handleSessionJoined as EventCallback },
      { event: "slide_changed", handler: handleSlideChanged as EventCallback },
      { event: "new_student_response", handler: handleNewResponse as EventCallback },
      { event: "student_response_received", handler: handleNewResponse as EventCallback },
      { event: "stats_updated", handler: handleStatsUpdated as EventCallback },
      { event: "student_joined", handler: handleStudentJoined as EventCallback },
      { event: "student_left", handler: handleStudentLeft as EventCallback },
      { event: "session_ended", handler: handleSessionEnded as EventCallback },
      { event: "session_not_found", handler: handleSessionNotFound as EventCallback },
      { event: "session_inactive", handler: handleSessionInactive as EventCallback },
      { event: "session_stats", handler: handleSessionStats as EventCallback },
      { event: "teacher_joined", handler: handleTeacherJoined as EventCallback },
      { event: "student_joined_success", handler: handleStudentJoinedSuccess as EventCallback },
      { event: "quiz_question_answered", handler: handleQuizQuestionAnswered as EventCallback },
      { event: "quiz_question_status_updated", handler: handleQuizQuestionStatusUpdated as EventCallback },
      { event: "next_quiz_question", handler: handleNextQuizQuestion as EventCallback },
      { event: "all_quiz_questions", handler: handleAllQuizQuestions as EventCallback },
    ];

    subscriptions.forEach(({ event, handler }) => {
      websocketService.on(event, handler);
    });

    if (!websocketService.isConnected()) {
      websocketService.connect().catch(console.error);
    }

    return () => {
      subscriptions.forEach(({ event, handler }) => {
        websocketService.off(event, handler);
      });
    };
  }, []);

  useEffect(() => {
    const handleReconnect = () => {
      if (sessionIdRef.current) {
        setTimeout(() => {
          websocketService.emit('reconnect_to_session', {
            sessionId: sessionIdRef.current,
            isTeacher: isTeacherRef.current,
            participantId: participantMetaRef.current.participantId,
            participantName: participantMetaRef.current.participantName,
            browserToken: participantMetaRef.current.browserToken,
            connectionId: participantMetaRef.current.connectionId,
          });
        }, 500);
      }
    };
  
    websocketService.on("reconnect", handleReconnect as EventCallback);
  
    return () => {
      websocketService.off("reconnect", handleReconnect as EventCallback);
    };
  }, []);

  const teacherJoinSession = useCallback((sessionId: string) => {
    sessionIdRef.current = sessionId;
    isTeacherRef.current = true;
    websocketService.teacherJoinSession(sessionId);
  }, []);

  const changeSlide = useCallback((sessionId: string, slideId: string) => {
    sessionIdRef.current = sessionId;
    isTeacherRef.current = true;
    currentSlideIdRef.current = slideId;
    websocketService.changeSlide(sessionId, slideId);
  }, []);

  const endSession = useCallback((sessionId: string) => {
    websocketService.endSession(sessionId);
    sessionIdRef.current = null;
    currentSlideIdRef.current = null;
    isTeacherRef.current = true;
  }, []);

  const studentJoinSession = useCallback(
    (sessionCode: string, participantName: string, browserToken?: string, connectionId?: string) => {
      isTeacherRef.current = false;
      participantMetaRef.current.participantName = participantName;
      participantMetaRef.current.browserToken = browserToken;
      participantMetaRef.current.connectionId = connectionId;
      websocketService.studentJoinSession(sessionCode, participantName, browserToken, connectionId);
    },
    [],
  );

  const submitResponse = useCallback((data: WsSubmitResponseData) => {
    websocketService.submitResponse(data);
  }, []);

  const markQuizAnswered = useCallback(
    (data: { sessionId: string; slideId: string; questionId: string }) => {
      websocketService.markQuizAnswered(data);
    },
    [],
  );

  const getNextQuizQuestion = useCallback(
    (data: { sessionId: string; slideId: string }) => {
      websocketService.getNextQuizQuestion(data);
    },
    [],
  );

  const getAllQuizQuestions = useCallback(
    (data: { sessionId: string; slideId: string }) => {
      websocketService.getAllQuizQuestions(data);
    },
    [],
  );

  const disconnect = useCallback(() => {
    websocketService.disconnect();
    sessionIdRef.current = null;
    currentSlideIdRef.current = null;
  }, []);

  const emit = useCallback((event: string, data: unknown) => {
    websocketService.emit(event, data);
  }, []);

  return {
    teacherJoinSession,
    changeSlide,
    endSession,
    studentJoinSession,
    submitResponse,
    markQuizAnswered,
    getNextQuizQuestion,
    getAllQuizQuestions,
    disconnect,
    emit,

    isConnected,
    connectionState: websocketService.getConnectionState(),
    socketId: websocketService.getSocketId(),
    lastEvent,

    websocketService,
  };
};