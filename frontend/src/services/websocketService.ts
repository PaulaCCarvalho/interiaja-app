import { io, Socket } from "socket.io-client";

export interface BaseEventData {
  sessionId: string;
  slideId?: string;
  timestamp?: string;
  [key: string]: unknown;
}

export interface SessionJoinedData extends BaseEventData {
  session: {
    id: string;
    code: string;
    isActive: boolean;
    currentSlideId?: string;
  };
}

export interface SlideChangedData extends BaseEventData {
  slideId: string;
  previousSlideId?: string;
}

export interface StudentResponseData extends BaseEventData {
  participantId: string;
  participantName?: string;
  response: unknown;
  type: string;
  responseTime?: number;
}

export interface StatsUpdatedData extends BaseEventData {
  stats: Record<string, unknown>;
}

export interface ParticipantData extends BaseEventData {
  participantId: string;
  participantName: string;
}

export interface SessionStatusData extends BaseEventData {
  reason?: string;
  message?: string;
}

export interface QuizQuestionData extends BaseEventData {
  questionId: string;
  question?: string;
  answeredAt?: string;
}

interface SubmitResponseData {
  sessionId: string;
  slideId: string;
  participantId: string;
  participantName?: string;
  response: unknown;
  type: string;
  responseTime: number;
}
export type EventCallback<T = unknown> = (data: T) => void;

export interface ConnectedParticipantsData {
  sessionId: string;
  connectedParticipants: number;
  activeSockets: number;
  teacherSockets: number;
  timestamp: string;
  connectionQuality?: {
    stable: number;
    unstable: number;
    recentlyDisconnected: number;
  };
}

export interface WebSocketEventHandlers {
  onConnectedParticipantsUpdate?: EventCallback<ConnectedParticipantsData>;
  onConnect?: () => void;
  onDisconnect?: (data: { reason: string }) => void;
  onError?: (error: Error) => void;
  onSessionJoined?: EventCallback<SessionJoinedData>;
  onSlideChanged?: EventCallback<SlideChangedData>;
  onNewResponse?: EventCallback<StudentResponseData>;
  onStatsUpdated?: EventCallback<StatsUpdatedData>;
  onStudentJoined?: EventCallback<ParticipantData>;
  onStudentLeft?: EventCallback<ParticipantData>;
  onSessionEnded?: EventCallback<SessionStatusData>;
  onSessionNotFound?: EventCallback<SessionStatusData>;
  onSessionInactive?: EventCallback<SessionStatusData>;
  onSessionStats?: EventCallback<StatsUpdatedData>;
  onTeacherJoined?: EventCallback<BaseEventData>;
  onStudentResponseReceived?: EventCallback<StudentResponseData>;

  onQuizQuestionAnswered?: EventCallback<QuizQuestionData>;
  onQuizQuestionStatusUpdated?: EventCallback<StatsUpdatedData>;
  onNextQuizQuestion?: EventCallback<QuizQuestionData>;
  onAllQuizQuestions?: EventCallback<{ questions: QuizQuestionData[] }>;
}

class WebSocketService {
  private static instance: WebSocketService;
  private socket: Socket | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private connectionPromise: Promise<void> | null = null;
  private isConnecting = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 50;
  private reconnectDelay = 1000;
  private shouldReconnect = true;

  private constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => {
        this.connect();
      });

      window.addEventListener("focus", () => {
        if (!this.isConnected() && this.shouldReconnect) {
          this.connect();
        }
      });
    }
  }

  public static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService();
    }
    return WebSocketService.instance;
  }

  connect(): Promise<void> {
    if (this.socket?.connected) {
      return Promise.resolve();
    }

    if (this.isConnecting && this.connectionPromise) {
      return this.connectionPromise;
    }

    this.isConnecting = true;
    this.shouldReconnect = true;

    this.connectionPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (this.isConnecting) {
          this.isConnecting = false;
          this.connectionPromise = null;
          this.handleReconnect();
          reject(new Error("Timeout de conexão WebSocket"));
        }
      }, 10000);

      try {
        const apiUrl =
          import.meta.env.VITE_SOCKET_URL || window.location.origin;

        this.socket = io(apiUrl, {
          transports: ["websocket", "polling"],
          timeout: 20000,
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 30000, 
          randomizationFactor: 0.5,
        });

        const onConnect = () => {
          clearTimeout(timeout);
          this.isConnecting = false;
          this.connectionPromise = null;
          this.reconnectAttempts = 0;
          this.setupEventListeners();
          resolve();
        };

        const onConnectError = (error: Error) => {
          clearTimeout(timeout);
          console.error("Erro de conexão WebSocket:", error);
          this.isConnecting = false;
          this.connectionPromise = null;
          this.handleReconnect();
          reject(error);
        };

        this.socket.once("connect", onConnect);
        this.socket.once("connect_error", onConnectError);

        this.socket.io.on("reconnect_attempt", (attempt: number) => {
          this.reconnectAttempts = attempt;
        });

        this.socket.io.on("reconnect", () => {
          this.reconnectAttempts = 0;
          this.emitToListeners("reconnect", {});
        });

        this.socket.io.on("reconnect_error", (error: Error) => {
          console.error("Erro na tentativa de reconexão:", error);
        });
      } catch (error) {
        clearTimeout(timeout);
        this.isConnecting = false;
        this.connectionPromise = null;
        reject(error as Error);
      }
    });

    return this.connectionPromise;
  }

  private handleReconnect(): void {
    if (
      this.reconnectAttempts < this.maxReconnectAttempts &&
      this.shouldReconnect
    ) {
      const delay = this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts);

      setTimeout(() => {
        if (this.shouldReconnect) {
          this.connect().catch(console.error);
        }
      }, delay);
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
    this.connectionPromise = null;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    // Eventos de conexão
    this.socket.on("connect", () => {
      this.emitToListeners("connect", { socketId: this.socket?.id });
    });

    this.socket.on("disconnect", (reason: string) => {
      this.emitToListeners("disconnect", { reason });

      if (reason !== "io client disconnect" && this.shouldReconnect) {
        this.handleReconnect();
      }
    });

    this.socket.on("connect_error", (error: Error) => {
      console.error("Erro de conexão WebSocket:", error);
      this.emitToListeners("error", error);
    });

    // Eventos da aplicação
    this.socket.on("slide_changed", (data: SlideChangedData) => {
      this.emitToListeners("slide_changed", data);
    });

    this.socket.on("new_student_response", (data: StudentResponseData) => {
      this.emitToListeners("new_student_response", data);
      this.emitToListeners("student_response", data);
    });

    this.socket.on("student_response_received", (data: StudentResponseData) => {
      this.emitToListeners("student_response_received", data);
      this.emitToListeners("new_student_response", data);
    });

    this.socket.on("stats_updated", (data: StatsUpdatedData) => {
      this.emitToListeners("stats_updated", data);
    });

    this.socket.on("student_joined", (data: ParticipantData) => {
      this.emitToListeners("student_joined", data);
    });

    this.socket.on("student_left", (data: ParticipantData) => {
      this.emitToListeners("student_left", data);
    });

    this.socket.on("session_ended", (data: SessionStatusData) => {
      this.emitToListeners("session_ended", data);
    });

    this.socket.on("session_not_found", (data: SessionStatusData) => {
      this.emitToListeners("session_not_found", data);
    });

    this.socket.on("session_inactive", (data: SessionStatusData) => {
      this.emitToListeners("session_inactive", data);
    });

    this.socket.on("session_stats", (data: StatsUpdatedData) => {
      this.emitToListeners("session_stats", data);
    });

    this.socket.on("session_joined", (data: SessionJoinedData) => {
      this.emitToListeners("session_joined", data);
    });

    this.socket.on("student_joined_success", (data: { sessionId: string; participantId: string; participantName: string }) => {
      this.emitToListeners("student_joined_success", data);
    });

    this.socket.on("teacher_joined", (data: BaseEventData) => {
      this.emitToListeners("teacher_joined", data);
    });

    this.socket.on("quiz_question_answered", (data: QuizQuestionData) => {
      this.emitToListeners("quiz_question_answered", data);
    });

    this.socket.on("quiz_question_status_updated", (data: StatsUpdatedData) => {
      this.emitToListeners("quiz_question_status_updated", data);
    });

    this.socket.on("next_quiz_question", (data: QuizQuestionData) => {
      this.emitToListeners("next_quiz_question", data);
    });

    this.socket.on(
      "connected_participants_update",
      (data: ConnectedParticipantsData) => {
        this.emitToListeners("connected_participants_update", data);
      },
    );

    this.socket.on(
      "all_quiz_questions",
      (data: { questions: QuizQuestionData[] }) => {
        this.emitToListeners("all_quiz_questions", data);
      },
    );
  }

  private emitWhenConnected(event: string, data: unknown): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
      return;
    }

    if (this.isConnecting && this.connectionPromise) {
      this.connectionPromise.then(() => {
        this.socket?.connected && this.socket.emit(event, data);
      }).catch(console.error);
      return;
    }

    this.connect().then(() => {
      this.socket?.connected && this.socket.emit(event, data);
    }).catch(console.error);
  }

  teacherJoinSession(sessionId: string): void {
    this.emitWhenConnected("teacher_join_session", { sessionId });
  }

  changeSlide(sessionId: string, slideId: string): void {
    this.emitWhenConnected("change_slide", {
      sessionId,
      slideId,
    });
  }

  endSession(sessionId: string): void {
    if (!this.socket?.connected) {
      return;
    }
    this.socket.emit("end_session", { sessionId });
  }

  studentJoinSession(
    sessionCode: string,
    participantName: string,
    browserToken?: string,
    connectionId?: string,
  ): void {
    if (!this.socket?.connected) {
      this.connect().then(() => {
        this.socket?.emit("student_join_session", {
          sessionCode,
          participantName,
          browserToken,
          connectionId,
        });
      });
      return;
    }

    this.socket.emit("student_join_session", {
      sessionCode,
      participantName,
      browserToken,
      connectionId,
    });
  }

  submitResponse(data: SubmitResponseData): void {
    if (!this.socket?.connected) {
      console.error("WebSocket não conectado para submitResponse");
      return;
    }

    this.socket.emit("student_response", data);
  }

  on(event: string, callback: EventCallback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    const eventListeners = this.listeners.get(event)!;
    eventListeners.add(callback);
  }

  off(event: string, callback: EventCallback): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  private emitToListeners(event: string, data: unknown): void {
    const eventListeners = this.listeners.get(event);

    if (eventListeners && eventListeners.size > 0) {
      eventListeners.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Erro no listener do evento ${event}:`, error);
        }
      });
    } else {
      console.warn(`Nenhum listener registrado para evento: ${event}`);
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getConnectionState(): string {
    if (!this.socket) return "disconnected";
    return this.socket.connected ? "connected" : "disconnected";
  }

  getSocketId(): string | undefined {
    return this.socket?.id;
  }

  getConnectionStatus(): {
    isConnected: boolean;
    socketId: string | undefined;
    isConnecting: boolean;
    hasSocket: boolean;
  } {
    return {
      isConnected: this.isConnected(),
      socketId: this.getSocketId(),
      isConnecting: this.isConnecting,
      hasSocket: !!this.socket,
    };
  }

  emit(event: string, data: unknown): void {
    if (!this.socket?.connected) {
      console.error(`WebSocket não conectado para emitir evento: ${event}`);
      return;
    }

    this.socket.emit(event, data);
  }

  markQuizAnswered(data: {
    sessionId: string;
    slideId: string;
    questionId: string;
  }): void {
    if (!this.socket?.connected) {
      console.error("WebSocket não conectado para markQuizAnswered");
      return;
    }

    this.socket.emit("mark_quiz_answered", data);
  }

  getNextQuizQuestion(data: { sessionId: string; slideId: string }): void {
    if (!this.socket?.connected) {
      console.error("WebSocket não conectado para getNextQuizQuestion");
      return;
    }

    this.socket.emit("get_next_quiz_question", data);
  }

  getAllQuizQuestions(data: { sessionId: string; slideId: string }): void {
    if (!this.socket?.connected) {
      console.error("WebSocket não conectado para getAllQuizQuestions");
      return;
    }

    this.socket.emit("get_all_quiz_questions", data);
  }
}

export const websocketService = WebSocketService.getInstance();
export type { SubmitResponseData };
