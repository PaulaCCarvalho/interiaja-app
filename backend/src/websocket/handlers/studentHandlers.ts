import type { PrismaClient } from "@prisma/client";
import type { ParticipantService } from "../../services/ParticipantService.js";
import type { RoomService } from "../../services/RoomService.js";
import type { SessionService } from "../../services/SessionService.js";
import type { CustomSocket, StudentJoinData } from "../../types/socket.js";

export class StudentHandlers {
  private onParticipantConnected?: (sessionId: string, participantId: string, socketId: string) => void;

  constructor(
    private sessionService: SessionService,
    private roomService: RoomService,
    private participantService: ParticipantService,
    private prisma: PrismaClient,
  ) {}

  setConnectionCallbacks(callbacks: {
    onConnected?: (sessionId: string, participantId: string, socketId: string) => void;
  }) {
    this.onParticipantConnected = callbacks.onConnected;
  }

  async handleStudentJoin(socket: CustomSocket, data: StudentJoinData) {
    try {
      const session = await this.sessionService.getSessionByIdOrCode(
        data.sessionCode,
      );

      if (!session || session.status !== "ACTIVE") {
        socket.emit("session_not_found", {
          message: "Sessão não encontrada ou inativa",
        });
        return;
      }

      const sessionRoom = `session:${session.id}`;
      socket.join(sessionRoom);

      let participantData;
      let isNewParticipant = false;
      let finalBrowserToken = data.browserToken;

      if (data.browserToken) {
        const result = await this.findParticipantByToken(
          session.id,
          data.browserToken,
          data,
        );

        if (result.participant) {
          participantData = result.participant;
        } else if (result.shouldCreateNew) {
          isNewParticipant = true;
          finalBrowserToken = this.generateBrowserToken();
        }
      }

      if (!participantData) {
        const participantName = data.participantName?.trim() || "Participante";

        participantData = await this.sessionService.joinSession(
          data.sessionCode,
          {
            name: participantName,
            isAnonymous: data.isAnonymous ?? false,
            browserToken: finalBrowserToken, 
            connectionId: data.connectionId,
          },
        );
      }

      this.setSocketStudentProperties(
        socket,
        session.id,
        participantData.id,
        data,
        finalBrowserToken,
      );

      if (this.onParticipantConnected) {
        this.onParticipantConnected(session.id, participantData.id, socket.id);
      }

      const totalParticipants =
        await this.participantService.getSessionParticipantCount(session.id);

      const joinData = {
        participantId: participantData.id,
        participantName: participantData.name,
        totalParticipants,
        sessionId: session.id,
        timestamp: new Date().toISOString(),
        isNewParticipant: isNewParticipant,
      };

      this.roomService.emitToTeachers(session.id, "student_joined", joinData);

      const sessionStatsData = {
        totalParticipants,
        currentSlide: session.currentSlideId,
        sessionId: session.id,
      };

      this.roomService.emitToTeachers(
        session.id,
        "session_stats",
        sessionStatsData,
      );
      this.roomService.emitToSession(
        session.id,
        "session_stats",
        sessionStatsData,
      );

      await this.participantService.sendCurrentSlideToParticipant(
        socket,
        session.id,
      );

      socket.emit("student_joined_success", {
        sessionId: session.id,
        participantId: participantData.id,
        participantName: participantData.name,
        isAnonymous: participantData.isAnonymous,
        currentSlide: session.currentSlideId,
        browserToken: finalBrowserToken,
        isNewParticipant,
      });

    } catch (error) {
      console.error("Erro ao aluno entrar na sessão:", error);
      socket.emit("error", {
        message: "Failed to join session",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  private async findParticipantByToken(
    sessionId: string,
    browserToken: string,
    data: StudentJoinData,
  ): Promise<{ participant: any | null; shouldCreateNew: boolean }> {
    const participant = await this.prisma.participant.findFirst({
      where: {
        sessionId,
        browserToken,
      },
    });
  
    if (!participant) {
      return { participant: null, shouldCreateNew: true };
    }
      
    await this.prisma.participant.update({
      where: { id: participant.id },
      data: {
        lastActive: new Date(),
        connectionId: data.connectionId,
      },
    });
    
    return { participant, shouldCreateNew: false };
  }

  private generateBrowserToken(): string {
    return `browser-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private setSocketStudentProperties(
    socket: CustomSocket,
    sessionId: string,
    participantId: string,
    data: StudentJoinData,
    browserToken?: string,
  ) {
    socket.sessionId = sessionId;
    socket.participantId = participantId;
    socket.browserToken = browserToken;
    socket.connectionId = data.connectionId;
    socket.isTeacher = false;
  }
}