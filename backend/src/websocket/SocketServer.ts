import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "http";
import type { SessionService } from "../services/SessionService.js";
import { RoomService } from "../services/RoomService.js";
import { StatsService } from "../services/StatsService.js";
import { ParticipantService } from "../services/ParticipantService.js";
import { TeacherHandlers } from "./handlers/teacherHandlers.js";
import { StudentHandlers } from "./handlers/studentHandlers.js";
import { SlideHandlers } from "./handlers/slideHandlers.js";
import { ResponseHandlers } from "./handlers/responseHandlers.js";
import type { CustomSocket } from "../types/socket.js";
import type { PrismaClient } from "@prisma/client";
import { corsOrigins } from "../config/cors.js";

export class SocketServer {
  private io: SocketIOServer;
  private roomService: RoomService;
  private statsService: StatsService;
  private participantService: ParticipantService;
  private prisma: PrismaClient;
  private sessionService: SessionService;
  private teacherHandlers: TeacherHandlers;
  private studentHandlers: StudentHandlers;
  private slideHandlers: SlideHandlers;
  private responseHandlers: ResponseHandlers;
  private connectedParticipants: Map<string, Set<string>> = new Map();

  constructor(
    server: HTTPServer,
    sessionService: SessionService,
    prisma: PrismaClient,
  ) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: corsOrigins,
        methods: ["GET", "POST"],
        credentials: true,
      },
      transports: ["websocket", "polling"],
      pingTimeout: 60000, // 60 segundos sem pong = desconectado
      pingInterval: 25000, // Enviar ping a cada 25 segundos
      connectTimeout: 45000, // Timeout de conexão inicial
      allowEIO3: true, // Permitir reconexão
    });

    this.prisma = prisma;
    this.sessionService = sessionService;
    this.cleanupOrphanedParticipants();

    this.roomService = new RoomService(this.io);
    this.statsService = new StatsService(prisma);
    this.participantService = new ParticipantService(prisma);

    this.teacherHandlers = new TeacherHandlers(
      prisma,
      this.roomService,
      this.participantService,
      this.statsService,
    );

    this.studentHandlers = new StudentHandlers(
      sessionService,
      this.roomService,
      this.participantService,
      prisma,
    );

    this.studentHandlers.setConnectionCallbacks({
      onConnected: (sessionId, participantId, socketId) => {
        this.trackParticipantConnection(sessionId, participantId, socketId);
      },
    });

    this.slideHandlers = new SlideHandlers(sessionService, this.roomService);
    this.responseHandlers = new ResponseHandlers(
      prisma,
      this.roomService,
      this.statsService,
    );

    this.initializeSocketHandlers();
  }

  private async updateSessionActivity(sessionId: string) {
    try {
      const session = await this.prisma.session.findUnique({
        where: { id: sessionId },
      });

      if (!session) {
        return;
      }

      await this.prisma.session.update({
        where: { id: sessionId },
        data: { lastActivityAt: new Date() },
      });
    } catch (error) {
      console.error("Erro ao atualizar atividade da sessão:", error);
    }
  }

  private initializeSocketHandlers() {
    this.io.on("connection", (socket: CustomSocket) => {
      socket.onAny((event, ...args) => {
        console.log(`Socket ${socket.id} evento: ${event}`, args);
      });

      socket.on("teacher_join_session", async (data) => {
        if (data.sessionId) {
          await this.updateSessionActivity(data.sessionId);
        }

        const session = await this.sessionService.getSessionByIdOrCode(
          data.sessionId,
        );
        if (
          session &&
          !session.currentSlideId &&
          session.presentation?.slides?.length > 0
        ) {
          const firstSlide = session.presentation.slides[0];
          if (firstSlide) {
            await this.sessionService.updateCurrentSlide(
              session.id,
              firstSlide.id,
            );

            this.roomService.emitToSession(session.id, "slide_changed", {
              slideId: firstSlide.id,
              slide: firstSlide,
            });
          }
        }

        this.teacherHandlers.handleTeacherJoin(socket, data);
        setTimeout(() => {
          this.emitConnectedParticipantsCount(data.sessionId);
          this.sendCurrentSlideToParticipant(socket, data.sessionId);
        }, 500);
      });

      socket.on("reconnect_to_session", (data: {
        sessionId: string;
        isTeacher: boolean;
        participantId?: string;
        participantName?: string;
        browserToken?: string;
        connectionId?: string;
      }) => {
        if (data.isTeacher) {
          socket.sessionId = data.sessionId;
          socket.isTeacher = true;

          socket.join(`teacher:${data.sessionId}`);
          socket.join(`session:${data.sessionId}`);

          this.emitConnectedParticipantsCount(data.sessionId);

        } else {
          socket.sessionId = data.sessionId;
          socket.participantId = data.participantId;
          socket.isTeacher = false;

          socket.join(`session:${data.sessionId}`);

          this.trackParticipantConnection(data.sessionId, data.participantId!, socket.id);

          this.sendCurrentSlideToParticipant(socket, data.sessionId);
        }
      });

      socket.on("student_join_session", async (data) => {
        try {
          const session = await this.sessionService.getSessionByIdOrCode(
            data.sessionCode,
          );
          if (!session || session.status !== "ACTIVE") {
            socket.emit("session_not_found", {
              message: "A sessão não foi encontrada ou não está mais ativa.",
              sessionCode: data.sessionCode,
            });
            return;
          }

          await this.updateSessionActivity(session.id);

          this.studentHandlers.handleStudentJoin(socket, data);

          setTimeout(() => {
            this.sendCurrentSlideToParticipant(socket, session.id);
          }, 500);
        } catch (error) {
          console.error("Erro ao verificar sessão:", error);
          socket.emit("error", { message: "Failed to join session" });
        }
      });

      socket.on("participant_sync_request", async (data: {
        sessionId: string;
        participantId: string;
      }) => {
        try {
          const session = await this.sessionService.getSessionByIdOrCode(data.sessionId);
          if (session && session.currentSlideId) {
            await this.sendCurrentSlideToParticipant(socket, data.sessionId);
            socket.emit("slide_changed", {
              slideId: session.currentSlideId,
              sessionId: data.sessionId,
              forceSync: true,
              timestamp: new Date().toISOString(),
              replay: true,
            });
            socket.emit("sync_completed", {
              success: true,
              message: "Sincronizado com o apresentador!",
            });
          }
        } catch (error) {
          console.error("Erro ao sincronizar participante:", error);
          socket.emit("sync_completed", {
            success: false,
            message: "Erro ao sincronizar",
          });
        }
      });

      socket.on("request_full_slide_stats", async (data: {
        sessionId: string;
        slideId: string;
      }) => {
        try {
          const stats = await this.statsService.getSlideStats(data.sessionId, data.slideId);

          // Enviar estatísticas completas de volta
          socket.emit("full_slide_stats_response", {
            sessionId: data.sessionId,
            slideId: data.slideId,
            stats: stats,
            timestamp: new Date().toISOString(),
          });
        } catch (error) {
          console.error("[SYNC] Erro ao buscar estatísticas completas:", error);
          socket.emit("error", { message: "Failed to fetch slide stats" });
        }
      });

      socket.on("request_full_session_sync", async (data: {
        sessionId: string;
      }) => {
        try {

          const session = await this.sessionService.getSessionByIdOrCode(data.sessionId);

          if (!session) {
            socket.emit("error", { message: "Session not found" });
            return;
          }

          const allStats: Record<string, any> = {};

          if (session.presentation?.slides) {
            for (const slide of session.presentation.slides) {
              if (slide.deletedAt) continue;
              const stats = await this.statsService.getSlideStats(data.sessionId, slide.id);
              allStats[slide.id] = stats;
            }
          }

          socket.emit("full_session_sync_response", {
            sessionId: data.sessionId,
            session: {
              id: session.id,
              code: session.code,
              status: session.status,
              currentSlideId: session.currentSlideId,
              lastActivityAt: session.lastActivityAt,
            },
            allStats: allStats,
            timestamp: new Date().toISOString(),
          });

        } catch (error) {
          socket.emit("error", { message: "Failed to sync session" });
        }
      });

      socket.on("stats_heartbeat", async (data: {
        sessionId: string;
        slideId: string;
        currentStatsHash?: string;
        lastUpdateTimestamp?: string;
      }) => {
        try {
          const currentStats = await this.statsService.getSlideStats(data.sessionId, data.slideId);

          const currentHash = JSON.stringify({
            totalResponses: currentStats.totalResponses,
            optionsCount: currentStats.options?.length,
            submissionsCount: currentStats.submissions?.length,
          });

          const needsUpdate = data.currentStatsHash !== currentHash;

          if (needsUpdate) {
            socket.emit("stats_heartbeat_response", {
              sessionId: data.sessionId,
              slideId: data.slideId,
              stats: currentStats,
              needsUpdate: true,
              timestamp: new Date().toISOString(),
            });
          } else {
            socket.emit("stats_heartbeat_response", {
              sessionId: data.sessionId,
              slideId: data.slideId,
              needsUpdate: false,
              timestamp: new Date().toISOString(),
            });
          }
        } catch (error) {
          console.error("[SYNC] Erro no stats heartbeat:", error);
        }
      });

      socket.on("check_participant_sync", async (data: {
        sessionId: string;
        participantId: string;
        currentSlideId: string;
        timestamp: string;
      }) => {
        try {
          const session = await this.sessionService.getSessionByIdOrCode(data.sessionId);
          if (session && session.currentSlideId !== data.currentSlideId) {
            await this.sendCurrentSlideToParticipant(socket, data.sessionId);
            socket.emit("slide_sync_corrected", {
              oldSlideId: data.currentSlideId,
              newSlideId: session.currentSlideId,
              timestamp: new Date().toISOString(),
            });
          }
        } catch (error) {
          console.error("Erro ao verificar sincronia:", error);
        }
      });

      socket.on("change_slide", async (data) => {
        try {
          if (data.sessionId) {
            await this.updateSessionActivity(data.sessionId);
          }

          if (!data?.sessionId || !data?.slideId) {
            socket.emit("error", { message: "Invalid slide change payload" });
            return;
          }

          await this.slideHandlers.handleChangeSlide(socket, data);
        } catch (error) {
          console.error("Erro ao processar change_slide:", error);
          socket.emit("error", { message: "Failed to change slide" });
        }
      });

      socket.on("student_response", async (data) => {
        if (data.sessionId) {
          await this.updateSessionActivity(data.sessionId);
        }

        this.responseHandlers.handleStudentResponse(socket, data);
      });

      socket.on("ping", (data: { timestamp: string; socketId?: string }) => {
        socket.emit("pong", {
          timestamp: data.timestamp,
          serverTimestamp: new Date().toISOString(),
          socketId: socket.id,
        });
      });

      socket.on(
        "check_slide_sync",
        (data: {
          sessionId: string;
          currentSlideId: string;
          timestamp: string;
        }) => {
          if (socket.isTeacher && data.sessionId) {
            this.sessionService
              .getSessionByIdOrCode(data.sessionId)
              .then((session) => {
                if (session) {
                  const isInSync =
                    session.currentSlideId === data.currentSlideId;

                  socket.emit("slide_sync_check", {
                    sessionId: data.sessionId,
                    currentSlideId: session.currentSlideId,
                    professorSlideId: data.currentSlideId,
                    isInSync,
                    timestamp: new Date().toISOString(),
                  });

                  if (!isInSync && session.currentSlideId) {
                    socket.emit("slide_changed", {
                      slideId: session.currentSlideId,
                      sessionId: data.sessionId,
                    });
                  }
                }
              })
              .catch(console.error);
          }
        },
      );

      socket.on(
        "participant_heartbeat",
        (data: {
          sessionId: string;
          participantId: string;
          currentSlideId: string;
          timestamp: string;
        }) => {
          if (!socket.isTeacher && data.sessionId) {
            this.sessionService
              .getSessionByIdOrCode(data.sessionId)
              .then((session) => {
                if (session) {
                  const isInSync =
                    session.currentSlideId === data.currentSlideId;

                  if (!isInSync && session.currentSlideId) {
                    socket.emit("slide_changed", {
                      slideId: session.currentSlideId,
                      sessionId: data.sessionId,
                      forceSync: true,
                    });
                  }
                }
              })
              .catch(console.error);

            this.updateSessionActivity(data.sessionId);
          }
        },
      );

      socket.on(
        "mark_quiz_answered",
        async (data: {
          sessionId: string;
          slideId: string;
          questionId: string;
        }) => {
          try {
            await this.updateSessionActivity(data.sessionId);

            const existingSubmission = await this.prisma.submission.findUnique({
              where: { id: data.questionId },
            });

            if (!existingSubmission) {
              console.error(`Submission não encontrada: ${data.questionId}`);
              socket.emit("error", {
                message: "Question not found",
                questionId: data.questionId,
              });
              return;
            }

            await this.prisma.submission.update({
              where: { id: data.questionId },
              data: {
                isAnswered: true,
                answeredAt: new Date(),
              },
              include: {
                participant: {
                  select: {
                    id: true,
                    name: true,
                    isAnonymous: true,
                  },
                },
              },
            });

            const unansweredQuestions = await this.prisma.submission.findMany({
              where: {
                slideId: data.slideId,
                isAnswered: false,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
              include: {
                participant: {
                  select: {
                    id: true,
                    name: true,
                    isAnonymous: true,
                  },
                },
              },
              orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            });

            const totalQuestions = await this.prisma.submission.count({
              where: {
                slideId: data.slideId,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
            });

            const answeredQuestions = await this.prisma.submission.count({
              where: {
                slideId: data.slideId,
                isAnswered: true,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
            });

            const pendingQuestions = totalQuestions - answeredQuestions;

            const nextQuestion =
              unansweredQuestions.length > 0 ? unansweredQuestions[0] : null;

            const responseData = {
              sessionId: data.sessionId,
              slideId: data.slideId,
              questionId: data.questionId,
              isAnswered: true,
              answeredAt: new Date().toISOString(),
              answeredBy: "professor",
              nextQuestion: nextQuestion
                ? {
                  id: nextQuestion.id,
                  text: nextQuestion.text,
                  position: nextQuestion.position,
                  participantId: nextQuestion.participant?.id,
                  participantName: nextQuestion.participant?.isAnonymous
                    ? "Anônimo"
                    : nextQuestion.participant?.name || "Participante",
                  createdAt: nextQuestion.createdAt,
                  isAnswered: false,
                }
                : null,
              stats: {
                totalQuestions,
                answeredQuestions,
                pendingQuestions,
              },
              timestamp: new Date().toISOString(),
            };

            this.roomService.emitToTeachers(
              data.sessionId,
              "quiz_question_answered",
              responseData,
            );

            this.roomService.emitToSession(
              data.sessionId,
              "quiz_question_status_updated",
              {
                sessionId: data.sessionId,
                slideId: data.slideId,
                questionId: data.questionId,
                isAnswered: true,
                stats: responseData.stats,
              },
            );
            await this.responseHandlers.emitStatsImmediately(
              data.sessionId,
              data.slideId,
              "QUIZ",
            );
          } catch (error) {
            console.error("Erro ao marcar pergunta como respondida:", error);
            socket.emit("error", {
              message: "Failed to mark question as answered",
            });
          }
        },
      );

      socket.on(
        "get_next_quiz_question",
        async (data: { sessionId: string; slideId: string }) => {
          try {
            await this.updateSessionActivity(data.sessionId);

            const nextQuestion = await this.prisma.submission.findFirst({
              where: {
                slideId: data.slideId,
                isAnswered: false,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
              include: {
                participant: {
                  select: {
                    id: true,
                    name: true,
                    isAnonymous: true,
                  },
                },
              },
              orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            });

            const totalQuestions = await this.prisma.submission.count({
              where: {
                slideId: data.slideId,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
            });

            const answeredQuestions = await this.prisma.submission.count({
              where: {
                slideId: data.slideId,
                isAnswered: true,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
            });

            const stats = {
              totalQuestions,
              answeredQuestions,
              pendingQuestions: totalQuestions - answeredQuestions,
            };

            socket.emit("next_quiz_question", {
              nextQuestion: nextQuestion
                ? {
                  id: nextQuestion.id,
                  text: nextQuestion.text,
                  position: nextQuestion.position,
                  participantId: nextQuestion.participant?.id,
                  participantName: nextQuestion.participant?.isAnonymous
                    ? "Anônimo"
                    : nextQuestion.participant?.name || "Participante",
                  createdAt: nextQuestion.createdAt,
                  isAnswered: false,
                }
                : null,
              stats,
            });
          } catch (error) {
            console.error("Erro ao obter próxima pergunta:", error);
            socket.emit("error", { message: "Failed to get next question" });
          }
        },
      );

      socket.on(
        "get_all_quiz_questions",
        async (data: { sessionId: string; slideId: string }) => {
          try {
            await this.updateSessionActivity(data.sessionId);

            const questions = await this.prisma.submission.findMany({
              where: {
                slideId: data.slideId,
                text: { not: null },
                participant: { sessionId: data.sessionId },
              },
              include: {
                participant: {
                  select: {
                    id: true,
                    name: true,
                    isAnonymous: true,
                  },
                },
              },
              orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            });

            const answeredQuestions = questions.filter(
              (q) => q.isAnswered,
            ).length;
            const totalQuestions = questions.length;
            const pendingQuestions = totalQuestions - answeredQuestions;

            const stats = {
              totalQuestions,
              answeredQuestions,
              pendingQuestions,
            };

            socket.emit("all_quiz_questions", {
              questions: questions.map((q: any, index: number) => ({
                id: q.id,
                text: q.text,
                position: q.position || index + 1,
                participantId: q.participant?.id,
                participantName: q.participant?.isAnonymous
                  ? "Anônimo"
                  : q.participant?.name || "Participante",
                createdAt: q.createdAt,
                isAnswered: q.isAnswered,
                answeredAt: q.answeredAt,
              })),
              stats,
            });
          } catch (error) {
            console.error("Erro ao obter todas as perguntas:", error);
            socket.emit("error", { message: "Failed to get questions" });
          }
        },
      );

      socket.on("end_session", async (data: { sessionId: string }) => {
        try {
          await this.sessionService.endSession(data.sessionId);

          const endData = {
            sessionId: data.sessionId,
            message: "Sessão finalizada pelo professor",
            endedAt: new Date().toISOString(),
          };

          this.roomService.emitToTeachers(data.sessionId, "session_ended", endData);
          this.roomService.emitToSession(data.sessionId, "session_ended", endData);

          setTimeout(() => {
            this.roomService.emitToSession(data.sessionId, "slide_changed", {
              sessionId: data.sessionId,
              slideId: null,
              forceSync: true,
              timestamp: new Date().toISOString(),
            });
          }, 300);
        } catch (error) {
          console.error("Erro ao finalizar sessão:", error);
          socket.emit("error", { message: "Failed to end session" });
        }
      });

      socket.on("disconnect", (reason: string) => {
        this.handleDisconnect(socket, reason);
      });

      socket.on("debug_session", async (data: { sessionCode: string }) => {
        try {
          const session = await this.sessionService.getSessionByIdOrCode(
            data.sessionCode,
          );
          if (session) {
            socket.emit("debug_session_response", {
              sessionId: session.id,
              code: session.code,
              status: session.status,
              participants: session.participants.length,
              currentSlideId: session.currentSlideId,
              lastActivity: session.lastActivityAt,
            });
          } else {
            socket.emit("debug_session_response", {
              error: "Session not found",
              sessionCode: data.sessionCode,
            });
          }
        } catch (error) {
          socket.emit("debug_session_response", {
            error: "Debug failed",
            details: error instanceof Error ? error.message : error,
          });
        }
      });
    });
  }

  private async sendCurrentSlideToParticipant(socket: CustomSocket, sessionId: string) {
    try {
      const session = await this.sessionService.getSessionByIdOrCode(sessionId);
      if (session && session.currentSlideId && session.presentation?.slides) {
        const currentSlide = session.presentation.slides.find(
          (s: any) => s.id === session.currentSlideId
        );

        if (currentSlide) {
          const slideData = {
            slideId: currentSlide.id,
            slide: {
              ...currentSlide,
              options: currentSlide.options || [],
              rankings: currentSlide.rankings || [],
              flashcards: currentSlide.flashcards || [],
            },
            sessionId: session.id,
            forceSync: true,
          };

          socket.emit("slide_changed", slideData);
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error("[SYNC] Erro ao enviar slide para participante:", error);
      return false;
    }
  }

  private async handleDisconnect(socket: CustomSocket, reason: string) {
    try {
      if (socket.sessionId && socket.participantId && !socket.isTeacher) {
        this.untrackParticipantConnection(socket.sessionId, socket.participantId, socket.id);
        await this.cleanupStudentDisconnect(socket);
      }

      if (socket.sessionId && socket.isTeacher) {
        await this.cleanupTeacherDisconnect(socket);
      }
    } catch (error) {
      console.error("Erro no disconnect:", error);
    } finally {
      const rooms = Array.from(socket.rooms || []);
      rooms.forEach((room) => {
        if (room !== socket.id) socket.leave(room);
      });
    }
  }

  private async cleanupStudentDisconnect(socket: CustomSocket) {
    await this.prisma.participant.update({
      where: { id: socket.participantId },
      data: {
        lastActive: new Date(),
      },
    });

    const totalParticipants = socket.sessionId
      ? await this.participantService.getSessionParticipantCount(
        socket.sessionId,
      )
      : 0;

    const activeParticipants = await this.prisma.participant.count({
      where: {
        sessionId: socket.sessionId,
        lastActive: {
          gte: new Date(Date.now() - 5 * 60 * 1000),
        },
      },
    });

    if (socket.sessionId) {
      this.roomService.emitToTeachers(socket.sessionId, "student_left", {
        participantId: socket.participantId,
        totalParticipants,
        activeParticipants,
        reason: "disconnected",
        sessionId: socket.sessionId,
      });
    }
  }

  private async cleanupTeacherDisconnect(socket: CustomSocket) {
    if (socket.sessionId && this.teacherHandlers) {
      this.teacherHandlers.removeTeacherJoined(socket.sessionId, socket.id);
    }
  }

  public emitToSession(sessionId: string, event: string, data: any) {
    this.roomService.emitToSession(sessionId, event, data);
  }

  public emitToTeachers(sessionId: string, event: string, data: any) {
    this.roomService.emitToTeachers(sessionId, event, data);
  }

  public emitToStudents(sessionId: string, event: string, data: any) {
    this.roomService.emitToStudents(sessionId, event, data);
  }

  private trackParticipantConnection(
    sessionId: string,
    participantId: string,
    socketId: string,
  ) {
    if (!this.connectedParticipants.has(sessionId)) {
      this.connectedParticipants.set(sessionId, new Set());
    }

    const sessionParticipants = this.connectedParticipants.get(sessionId)!;
    const connectionKey = `${participantId}:${socketId}`;
    sessionParticipants.add(connectionKey);

    this.emitConnectedParticipantsCount(sessionId);
  }

  private untrackParticipantConnection(
    sessionId: string,
    participantId: string,
    socketId?: string,
  ) {
    const sessionParticipants = this.connectedParticipants.get(sessionId);
    if (!sessionParticipants) {
      return;
    }

    if (socketId) {
      sessionParticipants.delete(`${participantId}:${socketId}`);
    } else {
      for (const connectionKey of Array.from(sessionParticipants)) {
        if (connectionKey.startsWith(`${participantId}:`)) {
          sessionParticipants.delete(connectionKey);
        }
      }
    }

    if (sessionParticipants.size === 0) {
      this.connectedParticipants.delete(sessionId);
    }

    this.emitConnectedParticipantsCount(sessionId);
  }

  private emitConnectedParticipantsCount(sessionId: string) {
    const sessionParticipants = this.connectedParticipants.get(sessionId);
    const connectedCount = sessionParticipants?.size || 0;

    const updateData = {
      sessionId,
      connectedParticipants: connectedCount,
      timestamp: new Date().toISOString(),
    };

    this.roomService.emitToTeachers(
      sessionId,
      "connected_participants_update",
      updateData,
    );

    this.roomService.emitToSession(
      sessionId,
      "connected_participants_update",
      updateData,
    );
  }

  private cleanupOrphanedParticipants() {
    setInterval(async () => {
      try {
        const allSockets = this.io.sockets.sockets.values();
        const activeSocketParticipantIds = new Set<string>();

        for (const clientSocket of allSockets) {
          const customSocket = clientSocket as unknown as CustomSocket;
          if (customSocket.participantId && !customSocket.isTeacher) {
            activeSocketParticipantIds.add(customSocket.participantId);
          }
        }

        for (const [sessionId, participantIds] of this.connectedParticipants.entries()) {
          const activeSocketKeys = new Set<string>();
          for (const clientSocket of allSockets) {
            const customSocket = clientSocket as unknown as CustomSocket;
            if (customSocket.participantId && !customSocket.isTeacher && customSocket.sessionId === sessionId) {
              activeSocketKeys.add(`${customSocket.participantId}:${customSocket.id}`);
            }
          }

          for (const connectionKey of Array.from(participantIds)) {
            if (!activeSocketKeys.has(connectionKey)) {
              participantIds.delete(connectionKey);
            }
          }

          if (participantIds.size === 0) {
            this.connectedParticipants.delete(sessionId);
          } else {
            this.connectedParticipants.set(sessionId, participantIds);
            this.emitConnectedParticipantsCount(sessionId);
          }
        }
      } catch (error) {
        console.error("[CLEANUP] Erro ao limpar participantes órfãos:", error);
      }
    }, 30000); // Executar a cada 30 segundos
  }
}