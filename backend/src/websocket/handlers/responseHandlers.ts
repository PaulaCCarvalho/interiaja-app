import { SessionStatus, type PrismaClient } from "@prisma/client";
import { FlashcardService } from "../../services/FlashcardService.js";
import type { RoomService } from "../../services/RoomService.js";
import type { StatsService } from "../../services/StatsService.js";
import type { CustomSocket, StudentResponseData } from "../../types/socket.js";

// Tipos auxiliares
interface RankingItem {
  id: string;
  itemId?: string;
  position: number;
}

interface RankingResponse {
  itemId: string;
  position: number;
}

interface QuizQuestionResponse {
  id: string;
  question: string;
  participantId?: string;
  participantName?: string;
  createdAt: Date;
  position: number;
  isAnswered: boolean;
}

// Função auxiliar para converter BigInt para Number
function serializeBigInt(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === "bigint") {
    return Number(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => serializeBigInt(item));
  }

  if (typeof obj === "object") {
    const result: any = {};
    for (const key in obj) {
      result[key] = serializeBigInt(obj[key]);
    }
    return result;
  }

  return obj;
}

export class ResponseHandlers {
  private statsDebounceTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor(
    private prisma: PrismaClient,
    private roomService: RoomService,
    private statsService: StatsService,
  ) { }

  async handleStudentResponse(socket: CustomSocket, data: StudentResponseData) {
    try {
      if (!data.sessionId || !data.slideId || !data.participantId) {
        console.error("Campos obrigatórios faltando:", {
          sessionId: data.sessionId,
          slideId: data.slideId,
          participantId: data.participantId,
        });
        socket.emit("error", {
          message: "Missing required fields in response",
        });
        return;
      }

      const validation = await this.validateResponse(data);
      if (!validation.valid) {
        console.error("Validação falhou:", validation.error);
        socket.emit("error", { message: validation.error });
        return;
      }

      const savedResponse = await this.saveResponse(data, socket);

      const responseData = this.buildResponseData(
        data,
        validation.participant!,
        savedResponse,
      );

      this.roomService.emitToTeachers(
        data.sessionId,
        "new_student_response",
        responseData,
      );

      this.roomService.emitToSession(
        data.sessionId,
        "student_response_received",
        responseData,
      );

      this.roomService.emitToSocket(
        socket.id,
        "student_response_received",
        responseData,
      );

      if (data.type === "RANKING") {
        setTimeout(async () => {
          await this.emitRankingStats(data.sessionId, data.slideId);
        }, 100);
      } else {
        await this.emitStatsImmediately(
          data.sessionId,
          data.slideId,
          data.type,
        );
      }

      socket.emit("response_acknowledged", {
        success: true,
        slideId: data.slideId,
        responseId: Array.isArray(savedResponse)
          ? savedResponse[0]?.id
          : savedResponse?.id,
      });
    } catch (err) {
      console.error("Erro ao processar resposta:", err);
      socket.emit("error", {
        message: "Failed to submit response",
        details: err instanceof Error ? err.message : err,
      });
    }
  }

  private async validateResponse(data: StudentResponseData) {
    const participant = await this.prisma.participant.findFirst({
      where: { id: data.participantId, sessionId: data.sessionId },
    });

    if (!participant) {
      console.error("Participante não encontrado");
      return { valid: false, error: "Participant not found in this session" };
    }

    const session = await this.prisma.session.findFirst({
      where: {
        id: data.sessionId,
        status: SessionStatus.ACTIVE,
      },
      include: {
        presentation: {
          include: {
            slides: {
              where: { id: data.slideId, deletedAt: null },
              include: {
                options: {
                  where: { deletedAt: null },
                },
                rankings: {
                  where: { deletedAt: null },
                },
                flashcards: {
                  where: { deletedAt: null },
                },
              },
            },
          },
        },
      },
    });

    if (!session) {
      console.error("Sessão não encontrada ou inativa");
      return { valid: false, error: "Session not found or inactive" };
    }

    const slide = session.presentation?.slides?.[0];
    if (!slide) {
      console.error("Slide não encontrado");
      return { valid: false, error: "Slide not found in this session" };
    }

    try {
      await this.validateActiveItems(data, slide);
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }

    return { valid: true, participant, session, slide };
  }

  /**
   * Valida se os itens da resposta ainda estão ativos
   */
  private async validateActiveItems(data: StudentResponseData, slide: any) {
    switch (data.type) {
      case "MULTIPLE_CHOICE": {
        if (!data.response.optionId) return;

        const optionIds = Array.isArray(data.response.optionId)
          ? data.response.optionId
          : [data.response.optionId];

        const activeOptions = await this.prisma.slideOption.count({
          where: {
            id: { in: optionIds },
            slideId: data.slideId,
            deletedAt: null,
          },
        });

        if (activeOptions !== optionIds.length) {
          const totalOptions = await this.prisma.slideOption.count({
            where: {
              id: { in: optionIds },
              slideId: data.slideId,
              deletedAt: null,
            },
          });

          if (totalOptions === optionIds.length) {
            throw new Error("Some options are no longer available");
          } else {
            throw new Error("Invalid options");
          }
        }
        break;
      }

      case "SCALE": {
        if (!data.response.optionId) return;

        const activeOption = await this.prisma.slideOption.findFirst({
          where: {
            id: data.response.optionId,
            slideId: data.slideId,
            deletedAt: null,
          },
        });

        if (!activeOption) {
          const optionExists = await this.prisma.slideOption.findFirst({
            where: {
              id: data.response.optionId,
              slideId: data.slideId,
            },
          });

          if (optionExists) {
            throw new Error("This scale option is no longer available");
          } else {
            throw new Error("Invalid scale option");
          }
        }
        break;
      }

      case "RANKING": {
        if (!data.response.rankings || !Array.isArray(data.response.rankings))
          return;

        const itemIds = data.response.rankings.map(
          (r: RankingItem) => r.itemId || r.id,
        );

        const activeItems = await this.prisma.rankingItem.count({
          where: {
            id: { in: itemIds },
            slideId: data.slideId,
            deletedAt: null,
          },
        });

        if (activeItems !== itemIds.length) {
          const totalItems = await this.prisma.rankingItem.count({
            where: {
              id: { in: itemIds },
              slideId: data.slideId,
              deletedAt: null,
            },
          });

          if (totalItems === itemIds.length) {
            throw new Error("Some ranking items are no longer available");
          } else {
            throw new Error("Invalid ranking items");
          }
        }
        break;
      }

      case "FLASHCARD": {
        if (!data.response.cardId) return;

        const activeFlashcard = await this.prisma.flashcard.findFirst({
          where: {
            id: data.response.cardId,
            slideId: data.slideId,
            deletedAt: null,
          },
        });

        if (!activeFlashcard) {
          const flashcardExists = await this.prisma.flashcard.findFirst({
            where: {
              id: data.response.cardId,
              slideId: data.slideId,
              deletedAt: null,
            },
          });

          if (flashcardExists) {
            throw new Error("This flashcard is no longer available");
          } else {
            throw new Error("Invalid flashcard");
          }
        }
        break;
      }

      case "QUIZ":
      case "OPEN_ENDED":
      case "WORD_CLOUD":
        break;

      default:
        console.warn(`Tipo não validado para itens ativos: ${data.type}`);
    }
  }

  private async saveResponse(data: StudentResponseData, socket?: CustomSocket) {
    switch (data.type) {
      case "MULTIPLE_CHOICE":
        if (!data.response.optionId) {
          throw new Error("optionId is required when type is MULTIPLE_CHOICE");
        }

        const submissions = [];
        const optionIds = Array.isArray(data.response.optionId)
          ? data.response.optionId
          : [data.response.optionId];

        for (const optionId of optionIds) {
          const submission = await this.prisma.submission.create({
            data: {
              slideId: data.slideId,
              participantId: data.participantId,
              optionId: optionId,
              value: data.response.value ?? 1,
              text:
                typeof data.response.text === "string"
                  ? data.response.text.trim()
                  : undefined,
              responseTime: data.responseTime,
            },
          });
          submissions.push(submission);
        }
        return submissions;

      case "QUIZ":
        const questionText = data.response.question || data.response.text;
        const tempId = data.response.id;

        if (!questionText || questionText.trim() === "") {
          throw new Error("Quiz question cannot be empty");
        }

        const existingSubmission = await this.prisma.submission.findFirst({
          where: {
            slideId: data.slideId,
            participantId: data.participantId,
            text: questionText.trim(),
            participant: {
              sessionId: data.sessionId,
            },
          },
        });

        if (existingSubmission) {
          if (socket && tempId) {
            this.roomService.emitToSocket(socket.id, "quiz_question_saved", {
              tempId: tempId,
              realId: existingSubmission.id,
              question: questionText.trim(),
              position: existingSubmission.position,
              isDuplicate: true,
            });
          }
          return existingSubmission;
        }

        const existingQuestionsCount = await this.prisma.submission.count({
          where: {
            slideId: data.slideId,
            slide: { deletedAt: null },
            text: { not: null },
            participant: { sessionId: data.sessionId },
          },
        });

        const quizResponse = await this.prisma.submission.create({
          data: {
            slideId: data.slideId,
            participantId: data.participantId,
            text: questionText.trim(),
            position: existingQuestionsCount + 1,
            responseTime: data.responseTime,
          },
        });
        this.roomService.emitToTeachers(
          data.sessionId,
          "quiz_question_received",
          {
            sessionId: data.sessionId,
            slideId: data.slideId,
            question: {
              id: quizResponse.id,
              question: questionText.trim(),
              participantId: data.participantId,
              participantName: data.participantName,
              createdAt: quizResponse.createdAt,
              position: existingQuestionsCount + 1,
              isAnswered: false,
            },
          },
        );

        if (socket && tempId) {
          this.roomService.emitToSocket(socket.id, "quiz_question_saved", {
            tempId: tempId,
            realId: quizResponse.id,
            question: questionText.trim(),
            position: existingQuestionsCount + 1,
            isDuplicate: false,
          });
        }

        return quizResponse;

      case "SCALE":
        if (!data.response.optionId || data.response.value === undefined) {
          throw new Error("optionId and value are required for SCALE");
        }
        return await this.prisma.scaleResponse.upsert({
          where: {
            slideId_participantId_optionId: {
              slideId: data.slideId,
              participantId: data.participantId,
              optionId: data.response.optionId,
            },
          },
          update: {
            value: data.response.value,
            responseTime: data.responseTime,
          },
          create: {
            slideId: data.slideId,
            participantId: data.participantId,
            optionId: data.response.optionId,
            value: data.response.value,
            responseTime: data.responseTime,
          },
        });

      case "OPEN_ENDED":
      case "WORD_CLOUD":
        if (!data.response.text || data.response.text.trim() === "") {
          throw new Error("Text response cannot be empty");
        }
        return await this.prisma.submission.create({
          data: {
            slideId: data.slideId,
            participantId: data.participantId,
            text: data.response.text.trim(),
            responseTime: data.responseTime,
          },
        });

      case "RANKING":
        if (!Array.isArray(data.response.rankings)) {
          console.error("Rankings não é um array:", data.response.rankings);
          throw new Error("Invalid rankings payload");
        }

        if (data.response.rankings.length === 0) {
          console.error("[RANKING] Rankings vazio - participante não classificou itens");
          return { id: "empty_ranking", empty: true };
        }

        const hasInvalidPosition = data.response.rankings.some(
          (r: RankingItem) => r.position === undefined || r.position === null
        );

        if (hasInvalidPosition) {
          console.error("[RANKING] Itens sem posição definida");
          throw new Error("All ranking items must have a position");
        }

        const processedRankings = data.response.rankings.map(
          (r: RankingItem) => ({
            itemId: r.itemId || r.id,
            position: r.position,
          })
        );

        // Verificar se os itens existem
        const itemIds = processedRankings.map((r: RankingResponse) => r.itemId);
        const existingItems = await this.prisma.rankingItem.findMany({
          where: {
            id: { in: itemIds },
            slideId: data.slideId,
          },
        });

        const existingItemIds = new Set(existingItems.map((item) => item.id));
        const missingItems = itemIds.filter(
          (id: string) => !existingItemIds.has(id),
        );

        if (missingItems.length > 0) {
          console.error("Itens de ranking não encontrados:", missingItems);
          throw new Error(
            `Ranking items not found: ${missingItems.join(", ")}`,
          );
        }

        // Remover votos anteriores
        await this.prisma.rankingVote.deleteMany({
          where: {
            participantId: data.participantId,
            item: { slideId: data.slideId },
          },
        });

        // Salvar novos votos
        const rankingResults = await Promise.all(
          processedRankings.map((r: RankingResponse) =>
            this.prisma.rankingVote.create({
              data: {
                itemId: r.itemId,
                participantId: data.participantId,
                position: r.position,
                responseTime: data.responseTime,
              },
              include: { item: true },
            }),
          ),
        );

        return rankingResults;

      case "FLASHCARD":
        if (!data.response.cardId || !data.response.comprehensionLevel) {
          throw new Error(
            "cardId and comprehensionLevel are required for FLASHCARD",
          );
        }

        const flashcardService = new FlashcardService(this.prisma);

        const result = await flashcardService.submitResponse({
          flashcardId: data.response.cardId,
          participantId: data.participantId,
          comprehensionLevel: data.response.comprehensionLevel,
          responseTime: data.response.responseTime || data.responseTime,
        });

        const aggregatedStats = await flashcardService.getSlideAggregatedStats(
          data.slideId,
          data.sessionId,
        );

        const serializedAggregatedStats = serializeBigInt(aggregatedStats);

        this.roomService.emitToSession(data.sessionId, "stats_updated", {
          sessionId: data.sessionId,
          slideId: data.slideId,
          stats: serializedAggregatedStats,
          type: "FLASHCARD",
          timestamp: new Date().toISOString(),
        });

        this.roomService.emitToTeachers(data.sessionId, "stats_updated", {
          sessionId: data.sessionId,
          slideId: data.slideId,
          stats: serializedAggregatedStats,
          type: "FLASHCARD",
          timestamp: new Date().toISOString(),
        });

        return result.response;

      default:
        console.error("Tipo de resposta não suportado:", data.type);
        throw new Error(`Tipo de resposta não suportado: ${data.type}`);
    }
  }

  private buildResponseData(
    data: StudentResponseData,
    participant: any,
    savedResponse: any,
  ) {
    let position = null;
    if (data.type === "QUIZ" && savedResponse && savedResponse.position) {
      position = savedResponse.position;
    }

    const responseData = {
      sessionId: data.sessionId,
      slideId: data.slideId,
      participantId: data.participantId,
      participantName:
        data.participantName ?? participant.name ?? "Participante",
      response: data.response,
      type: data.type,
      timestamp: new Date().toISOString(),
      responseId: Array.isArray(savedResponse)
        ? savedResponse[0]?.id
        : savedResponse?.id,
      position: position,
    };

    return responseData;
  }

  private async emitRankingStats(sessionId: string, slideId: string) {
    try {
      const stats = await this.statsService.getSlideStats(sessionId, slideId);

      // Serializar para evitar BigInt
      const serializedStats = serializeBigInt(stats);

      if (serializedStats.rankings && Array.isArray(serializedStats.rankings)) {
        serializedStats.rankings.sort((a: any, b: any) =>
          (a.averagePosition || 0) - (b.averagePosition || 0)
        );

        serializedStats.rankings.forEach((item: any, index: number) => {
          item.visualPosition = index + 1;
        });
      }

      const statsData = {
        sessionId,
        slideId,
        stats: serializedStats,
        type: "RANKING",
        timestamp: new Date().toISOString(),
        debug: {
          totalResponses: serializedStats.totalResponses || 0,
          totalVotes: (serializedStats as any).totalVotes || 0,
          rankingsCount: serializedStats.rankings?.length || 0,
        },
      };

      this.roomService.emitToTeachers(sessionId, "stats_updated", statsData);

      this.roomService.emitToSession(sessionId, "stats_updated", statsData);

      this.roomService.emitToTeachers(sessionId, "ranking_stats_updated", {
        sessionId,
        slideId,
        rankings: serializedStats.rankings || [],
        totalResponses: serializedStats.totalResponses || 0,
        timestamp: new Date().toISOString(),
      });

    } catch (error) {
      console.error("[RANKING] Erro ao emitir estatísticas:", error);
    }
  }

  public async emitStatsImmediately(
    sessionId: string,
    slideId: string,
    type?: string,
  ) {
    try {
      const stats = await this.statsService.getSlideStats(sessionId, slideId);

      // Serializar para evitar BigInt
      const serializedStats = serializeBigInt(stats);

      const statsData = {
        sessionId,
        slideId,
        stats: serializedStats,
        type,
        timestamp: new Date().toISOString(),
      };

      this.roomService.emitToTeachers(sessionId, "stats_updated", statsData);
      this.roomService.emitToSession(sessionId, "stats_updated", statsData);
    } catch (error) {
      console.error("Erro ao obter estatísticas:", error);
    }
  }

  private debouncedEmitStatsUpdated(
    sessionId: string,
    slideId: string,
    delayMs = 500,
  ) {
    const key = `${sessionId}:${slideId}`;

    if (this.statsDebounceTimers.has(key)) {
      clearTimeout(this.statsDebounceTimers.get(key)!);
    }

    const timer = setTimeout(async () => {
      await this.emitStatsImmediately(sessionId, slideId);
      this.statsDebounceTimers.delete(key);
    }, delayMs);

    this.statsDebounceTimers.set(key, timer);
  }

  public async getAllQuizQuestions(sessionId: string, slideId: string) {
    try {
      const questions = await this.prisma.submission.findMany({
        where: {
          slideId: slideId,
          text: { not: null },
          participant: { sessionId: sessionId },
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

      return questions.map(
        (q: any, index: number): QuizQuestionResponse => ({
          id: q.id,
          question: q.text || "",
          participantId: q.participant?.id,
          participantName: q.participant?.isAnonymous
            ? "Anônimo"
            : q.participant?.name || "Participante",
          createdAt: q.createdAt,
          position: q.position || index + 1,
          isAnswered: q.isAnswered || false,
        }),
      );
    } catch (error) {
      console.error("Erro ao obter questões QUIZ:", error);
      return [];
    }
  }
}