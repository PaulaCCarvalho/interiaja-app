import type { RoomService } from "../../services/RoomService.js";
import type { ParticipantService } from "../../services/ParticipantService.js";
import type { StatsService } from "../../services/StatsService.js";
import type { CustomSocket } from "../../types/socket.js";
import { SessionStatus, type PrismaClient } from "@prisma/client";

export class TeacherHandlers {
  constructor(
    private prisma: PrismaClient,
    private roomService: RoomService,
    private participantService: ParticipantService,
    private statsService: StatsService
  ) {}

  private teacherJoinedSessions = new Map<string, Set<string>>();

  async handleTeacherJoin(socket: CustomSocket, data: { sessionId: string }) {
    try {
      const sessionId = data.sessionId;

      if (this.hasTeacherJoined(sessionId, socket.id)) {
        return;
      }

      socket.sessionId = sessionId;
      socket.isTeacher = true;

      const teacherRoom = `teacher:${sessionId}`;
      const sessionRoom = `session:${sessionId}`;
      
      socket.join(teacherRoom);
      socket.join(sessionRoom);

      this.markTeacherJoined(sessionId, socket.id);

      const session = await this.prisma.session.findUnique({
        where: { id: sessionId },
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                include: {
                  options: { where: { deletedAt: null } },
                  rankings: { where: { deletedAt: null } },
                  flashcards: {
                    where: { deletedAt: null },
                    include: {
                      stats: true,
                    },
                  },
                },
                orderBy: { position: "asc" },
              },
            },
          },
          participants: true,
        },
      });

      if (!session) {
        socket.leave(teacherRoom);
        socket.leave(sessionRoom);
        socket.sessionId = undefined;
        socket.isTeacher = false;
        
        socket.emit("session_not_found", {
          message: "Session not found",
          sessionId: sessionId,
        });
        return;
      }

      const formattedSession = {
        ...session,
        presentation: {
          ...session.presentation,
          slides: session.presentation.slides.map((slide: any) => ({ ...slide, submissions: [], responses: [] })),
        },
      };

      socket.emit("session_joined", {
        session: {
          id: formattedSession.id,
          code: formattedSession.code,
          isActive: formattedSession.status === SessionStatus.ACTIVE,
          currentSlideId: formattedSession.currentSlideId,
          presentation: formattedSession.presentation,
          participants: [],
          responses: [],
        },
        totalParticipants: 0,
        sessionStats: {
          totalResponses: 0,
          activeParticipants: 0,
          lastActivity: new Date().toISOString(),
        },
      });

      this.roomService.emitToTeachers(sessionId, "session_stats", {
        totalParticipants: 0,
        currentSlide: session.currentSlideId,
        sessionId: session.id,
        teacherJoined: true,
        teacherSocketId: socket.id,
      });

      if (session.currentSlideId) {
        const currentStats = await this.statsService.getSlideStats(
          sessionId,
          session.currentSlideId
        );

        socket.emit("stats_updated", {
          sessionId: session.id,
          slideId: session.currentSlideId,
          stats: currentStats,
        });

        this.roomService.emitToTeachers(sessionId, "stats_updated", {
          sessionId: session.id,
          slideId: session.currentSlideId,
          stats: currentStats,
        });
      }

      socket.on("disconnect", () => {
        this.removeTeacherJoined(sessionId, socket.id);
      });
      
    } catch (error) {
      console.error("Erro ao professor entrar na sessão:", error);
      socket.emit("error", { message: "Failed to join session" });
    }
  }

  private hasTeacherJoined(sessionId: string, socketId: string): boolean {
    const sessionTeachers = this.teacherJoinedSessions.get(sessionId);
    return sessionTeachers ? sessionTeachers.has(socketId) : false;
  }

  private markTeacherJoined(sessionId: string, socketId: string): void {
    if (!this.teacherJoinedSessions.has(sessionId)) {
      this.teacherJoinedSessions.set(sessionId, new Set());
    }
    this.teacherJoinedSessions.get(sessionId)!.add(socketId);
  }

  public removeTeacherJoined(sessionId: string, socketId: string): void {
    const sessionTeachers = this.teacherJoinedSessions.get(sessionId);
    if (sessionTeachers) {
      sessionTeachers.delete(socketId);
      if (sessionTeachers.size === 0) {
        this.teacherJoinedSessions.delete(sessionId);
      }
    }
  }

  private formatAllSessionResponses(session: any) {
    const allResponses: any[] = [];

    session.presentation.slides.forEach((slide: any) => {
      const submissions = slide.quizQuestions || slide.submissions;

      submissions.forEach((submission: any) => {
        allResponses.push({
          id: submission.id,
          participantId: submission.participant?.id,
          participantName: submission.participant?.isAnonymous
            ? "Anônimo"
            : submission.participant?.name || "Participante",
          slideId: slide.id,
          slideType: slide.type,
          response: {
            type: "submission",
            optionId: submission.optionId,
            text: submission.text,
            value: submission.value,
            question: submission.question,
            position: submission.position,
            isAnswered: submission.isAnswered,
          },
          timestamp: submission.createdAt,
        });
      });

      slide.responses.forEach((response: any) => {
        allResponses.push({
          id: response.id,
          participantId: response.participant?.id,
          participantName: response.participant?.isAnonymous
            ? "Anônimo"
            : response.participant?.name || "Participante",
          slideId: slide.id,
          slideType: slide.type,
          response: {
            type: "scale",
            optionId: response.optionId,
            value: response.value,
            optionText: response.option?.text,
          },
          timestamp: response.createdAt,
        });
      });

      slide.rankings.forEach((ranking: any) => {
        ranking.votes.forEach((vote: any) => {
          allResponses.push({
            id: vote.id,
            participantId: vote.participant?.id,
            participantName: vote.participant?.isAnonymous
              ? "Anônimo"
              : vote.participant?.name || "Participante",
            slideId: slide.id,
            slideType: slide.type,
            response: {
              type: "ranking",
              itemId: ranking.id,
              itemText: ranking.text,
              position: vote.position,
            },
            timestamp: vote.createdAt,
          });
        });
      });
    });

    return allResponses.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  private calculateTotalResponses(session: any): number {
    let total = 0;

    session.presentation.slides.forEach((slide: any) => {
      total += (slide.quizQuestions || slide.submissions).length;
      total += slide.responses.length;
      total += slide.rankings.reduce(
        (sum: number, ranking: any) => sum + ranking.votes.length,
        0
      );
    });

    return total;
  }

  private getLastActivity(session: any): string | null {
    let lastActivity: string | null = null;

    session.presentation.slides.forEach((slide: any) => {
      const submissions = slide.quizQuestions || slide.submissions;

      submissions.forEach((submission: any) => {
        const activityDate = submission.answeredAt || submission.createdAt;
        if (!lastActivity || activityDate > lastActivity) {
          lastActivity = activityDate;
        }
      });

      slide.responses.forEach((response: any) => {
        if (!lastActivity || response.createdAt > lastActivity) {
          lastActivity = response.createdAt;
        }
      });

      slide.rankings.forEach((ranking: any) => {
        ranking.votes.forEach((vote: any) => {
          if (!lastActivity || vote.createdAt > lastActivity) {
            lastActivity = vote.createdAt;
          }
        });
      });
    });

    return lastActivity;
  }
}