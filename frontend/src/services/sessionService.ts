import { api } from "../lib/axiosConfig";

export interface Session {
  id: string;
  presentation: {
    title: string;
    id: string;
  };
  code: string;
  isActive: boolean;
  currentSlideId?: string | null;
  createdAt: string;
  endedAt?: string | null;
  participants?: Participant[];
}

export interface Participant {
  id: string;
  name: string;
  isAnonymous: boolean;
  joinedAt: string;
  lastActive: string;
  browserToken?: string;
  connectionId?: string;
}

export interface JoinSessionData {
  name: string;
  isAnonymous: boolean;
  browserToken: string;
  connectionId: string;
}

export interface SlideResponse {
  slideId: string;
  responses: Array<{
    id: string;
    participantId: string;
    response: unknown;
    createdAt: string;
    type: string;
  }>;
}

class SessionService {
  private sessionCache = new Map<string, Session>();

  async createSession(presentationId: string): Promise<Session> {
    try {
      this.sessionCache.delete(presentationId);

      const response = await api.post<Session>(
        `/sessions/presentations/${presentationId}/sessions`
      );
      const session = response.data;

      this.sessionCache.set(presentationId, session);

      return session;
    } catch (error) {
      console.error("Erro ao criar sessão:", error);
      throw error;
    }
  }

  async getSessionByCode(code: string): Promise<Session> {
    const response = await api.get<Session>(`/sessions/${code}`);
    return response.data;
  }

  async joinSession(
    code: string,
    data: JoinSessionData
  ): Promise<{ session: Session; participant: Participant }> {
    const response = await api.post<{ session: Session; participant: Participant }>(
      `/sessions/${code}/join`,
      data
    );
    return response.data;
  }

  async updateCurrentSlide(sessionId: string, slideId: string): Promise<Session> {
    const response = await api.put<Session>(`/sessions/${sessionId}/current-slide`, {
      slideId,
    });
    return response.data;
  }

  async endSession(sessionId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await api.post<{ success: boolean; message?: string }>(
        `/sessions/${sessionId}/end`
      );

      for (const [key, session] of this.sessionCache.entries()) {
        if (session.id === sessionId) {
          this.sessionCache.delete(key);
          break;
        }
      }

      return response.data;
    } catch (error) {
      console.error("Erro ao encerrar sessão:", error);
      throw error;
    }
  }

  async getSessionParticipants(sessionId: string): Promise<Participant[]> {
    try {
      const response = await api.get<Participant[]>(
        `/sessions/${sessionId}/participants`
      );
      return response.data;
    } catch (error) {
      console.warn("Endpoint de participantes não disponível:", error);
      return [];
    }
  }

  async getSessionResponses(sessionId: string, slideId: string): Promise<SlideResponse> {
    try {
      const response = await api.get<SlideResponse>(
        `/sessions/${sessionId}/responses/${slideId}`
      );
      return response.data;
    } catch (error) {
      console.warn("Endpoint de respostas não disponível:", error);
      return {
        slideId,
        responses: []
      };
    }
  }

  clearCache(): void {
    this.sessionCache.clear();
  }

  getCachedSession(presentationId: string): Session | undefined {
    return this.sessionCache.get(presentationId);
  }
}

export const sessionService = new SessionService();