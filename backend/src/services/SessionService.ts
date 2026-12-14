import { PrismaClient, SessionStatus } from "@prisma/client";
import type { JoinSessionInput } from "../utils/validations.js";
import { SessionManagementService } from "./SessionManegementService.js";
import { StatsService } from "./StatsService.js";

interface PresentationSettings {
  allowAnonymous?: boolean;
  requireName?: boolean;
  defaultTheme?: string;
  maxParticipants?: number;
}

export class SessionService {
  private managementService: SessionManagementService;
  private statsService: StatsService;

  constructor(private prisma: PrismaClient) {
    this.managementService = new SessionManagementService(prisma);
    this.statsService = new StatsService(prisma);
  }

  async generateSessionCode(): Promise<string> {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code: string;

    do {
      code = "";
      for (let i = 0; i < 6; i++) {
        code += characters.charAt(
          Math.floor(Math.random() * characters.length),
        );
      }
    } while (await this.prisma.session.findUnique({ where: { code } }));

    return code;
  }

  async createSession(presentationId: string): Promise<any> {
    try {
      const newSession =
        await this.managementService.createSession(presentationId);

      const sessionWithRelations = await this.prisma.session.findUnique({
        where: { id: newSession.id },
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                include: {
                  options: { where: { deletedAt: null } },
                },
              },
            },
          },
          participants: true,
        },
      });

      return sessionWithRelations;
    } catch (error) {
      console.error("Error creating session:", error);
      throw error;
    }
  }

  async joinSession(
    sessionCode: string,
    data: JoinSessionInput & {
      browserToken?: string;
      connectionId?: string;
    },
    userId?: string,
  ) {

    const session = await this.prisma.session.findFirst({
      where: {
        code: sessionCode,
        status: SessionStatus.ACTIVE,
      },
      include: {
        presentation: {
          include: {
            slides: {
              where: { deletedAt: null },
              include: {
                options: {
                  where: { deletedAt: null },
                },
                rankings: {
                  where: { deletedAt: null },
                  include: {
                    votes: true,
                  },
                },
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
      },
    });

    if (!session) {
      console.error(`Sessão ativa não encontrada para código: ${sessionCode}`);
      throw new Error("Session not found or inactive");
    }

    // Atualizar última atividade
    await this.managementService.updateSessionActivity(session.id);

    const settings = session.presentation.settings as PresentationSettings;
    const allowAnonymous = settings?.allowAnonymous !== false;

    if (!allowAnonymous && (!data.name || data.name.trim() === "")) {
      throw new Error("Name is required for this session");
    }

    const participantName =
      data.isAnonymous || !data.name ? "Participante" : data.name;

    let participant;

    if (data.browserToken) {
      participant = await this.prisma.participant.findFirst({
        where: {
          sessionId: session.id,
          browserToken: data.browserToken,
        },
      });
    }

    if (participant) {
      participant = await this.prisma.participant.update({
        where: { id: participant.id },
        data: {
          lastActive: new Date(),
          name: participantName,
          connectionId: data.connectionId,
        },
      });
    } else {
      participant = await this.prisma.participant.create({
        data: {
          sessionId: session.id,
          userId,
          name: participantName,
          isAnonymous: data.isAnonymous || false,
          browserToken: data.browserToken,
          connectionId: data.connectionId,
        },
      });
    }

    const participantWithRelations = await this.prisma.participant.findUnique({
      where: { id: participant.id },
      include: {
        session: {
          include: {
            presentation: {
              include: {
                slides: {
                  where: { deletedAt: null },
                  include: {
                    options: {
                      where: { deletedAt: null },
                    },
                    rankings: {
                      where: { deletedAt: null },
                      include: {
                        votes: true,
                      },
                    },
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
          },
        },
      },
    });

    return participantWithRelations!;
  }

  async getSessionByIdOrCode(identifier: string) {
    // Tenta primeiro como ID
    const isUUID =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        identifier,
      );

    let session;

    if (isUUID) {
      session = await this.prisma.session.findUnique({
        where: { id: identifier },
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                include: {
                  options: {
                    where: { deletedAt: null },
                  },
                  rankings: {
                    where: { deletedAt: null },
                    include: {
                      votes: true,
                    },
                  },
                  flashcards: {
                    where: { deletedAt: null },
                    include: {
                      stats: true,
                    },
                  },
                  submissions: {
                    where: {
                      participant: { sessionId: identifier },
                      slide: { deletedAt: null }
                    },
                  },
                  responses: {
                    where: {
                      participant: { sessionId: identifier },
                      slide: { deletedAt: null }
                    },
                  },
                },
                orderBy: { position: "asc" },
              },
            },
          },
          participants: {
            orderBy: { joinedAt: "desc" },
          },
        },
      });
    } else {
      session = await this.prisma.session.findFirst({
        where: { code: identifier },
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                include: {
                  options: {
                    where: { deletedAt: null },
                  },
                  rankings: {
                    where: { deletedAt: null },
                    include: {
                      votes: true,
                    },
                  },
                  flashcards: {
                    where: { deletedAt: null }, 
                    include: {
                      stats: true,
                    },
                  },
                  submissions: {
                    where: {
                      participant: { session: { code: identifier } },
                      slide: { deletedAt: null }
                    },
                  },
                  responses: {
                    where: {
                      participant: { session: { code: identifier } },
                      slide: { deletedAt: null }
                    },
                  },
                },
                orderBy: { position: "asc" },
              },
            },
          },
          participants: {
            orderBy: { joinedAt: "desc" },
          },
        },
      });
    }

    if (session) {
      return {
        ...session,
        isActive: session.status === SessionStatus.ACTIVE,
      };
    }

    return null;
  }

  async updateCurrentSlide(sessionId: string, slideId: string) {
    const slide = await this.prisma.slide.findFirst({
      where: {
        id: slideId,
        deletedAt: null, 
      },
    });

    if (!slide) {
      throw new Error("Slide não encontrado ou foi excluído");
    }

    const session = await this.prisma.session.update({
      where: { id: sessionId },
      data: {
        currentSlideId: slideId,
        lastActivityAt: new Date(),
      },
      include: {
        presentation: {
          include: {
            slides: {
              where: { deletedAt: null },
              include: {
                options: {
                  where: { deletedAt: null }, 
                },
                rankings: {
                  where: { deletedAt: null },
                  include: {
                    votes: true,
                  },
                },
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

    return session;
  }

  async updateCurrentSlideByCode(sessionCode: string, slideId: string) {
    const session = await this.prisma.session.findUnique({
      where: { code: sessionCode },
    });

    if (!session) {
      throw new Error("Sessão não encontrada");
    }

    return this.updateCurrentSlide(session.id, slideId);
  }

  async endSession(sessionId: string): Promise<any> {
    try {
      await this.managementService.closeSession(sessionId);

      const updatedSession = await this.prisma.session.findUnique({
        where: { id: sessionId },
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                include: {
                  options: { where: { deletedAt: null } },
                },
              },
            },
          },
        },
      });

      return updatedSession;
    } catch (error) {
      console.error("Error ending session:", error);
      throw error;
    }
  }

  async removeParticipant(participantId: string): Promise<void> {
    try {
      await this.prisma.participant.delete({
        where: { id: participantId },
      });
    } catch (error) {
      console.error("Error removing participant:", error);
      throw error;
    }
  }

  async getParticipant(participantId: string) {
    return this.prisma.participant.findUnique({
      where: { id: participantId },
    });
  }

  async cleanupOrphanedSessions(): Promise<void> {
    try {
      await this.managementService.expireInactiveSessions();
    } catch (error) {
      console.error("Erro ao limpar sessões órfãs:", error);
    }
  }

  async getSessionStatistics(sessionCode: string) {
    const session = await this.getSessionByIdOrCode(sessionCode);

    if (!session) {
      throw new Error("Session not found");
    }

    return {
      sessionCode,
      totalParticipants: session.participants.length,
      currentSlide: session.currentSlideId,
      presentation: {
        title: session.presentation.title,
        totalSlides: session.presentation.slides.filter((slide) => !slide.deletedAt).length,
      },
    };
  }

  async removeParticipantFromSession(
    sessionId: string,
    participantId: string,
  ): Promise<void> {
    try {
      const session = await this.prisma.session.findUnique({
        where: { id: sessionId, status: SessionStatus.ACTIVE },
      });

      if (!session) {
        throw new Error("Session not found or inactive");
      }

      const participant = await this.prisma.participant.findUnique({
        where: { id: participantId },
      });

      if (!participant) {
        throw new Error("Participant not found");
      }

      await this.prisma.participant.delete({
        where: { id: participantId },
      });

    } catch (error) {
      console.error("Error removing participant:", error);
      throw error;
    }
  }

  async listActiveSessions() {
    const activeSessions = await this.prisma.session.findMany({
      where: {
        status: SessionStatus.ACTIVE,
      },
      include: {
        presentation: {
          select: {
            id: true,
            title: true,
            slides: {
              where: { deletedAt: null },
              select: { id: true },
            },
          },
        },
        participants: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return activeSessions;
  }

  async getSessionHistory(presentationId: string, page: number = 1) {
    return this.managementService.getArchivedSessions(presentationId, page);
  }

  async restoreSession(sessionId: string) {
    return this.managementService.restoreArchivedSession(sessionId);
  }

  async deleteSession(sessionId: string, confirm: boolean = false) {
    if (!confirm) {
      throw new Error("Confirmação necessária para deletar sessão");
    }
    return this.managementService.permanentlyDeleteSession(sessionId);
  }

  async getActiveSession(presentationId: string) {
    try {
      const session = await this.prisma.session.findFirst({
        where: {
          presentationId: presentationId,
          status: "ACTIVE",
        },
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                select: { id: true, type: true },
              },
            },
          },
          participants: {
            select: {
              id: true,
              name: true,
              isAnonymous: true,
              joinedAt: true,
              lastActive: true,
            },
          },
          _count: {
            select: { participants: true },
          },
        },
      });
      return session;
    } catch (error) {
      console.error("Erro ao obter sessão ativa:", error);
      throw error;
    }
  }

  async getFullSessionData(sessionId: string) {
    try {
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
                  flashcards: { where: { deletedAt: null } },
                },
                orderBy: { position: 'asc' },
              },
            },
          },
          participants: {
            include: {
              submissions: {
                where: { slide: { deletedAt: null } },
                orderBy: { createdAt: 'asc' },
              },
              scaleResponse: {
                where: { slide: { deletedAt: null } },
              },
              rankingVote: {
                include: { item: true },
              },
              flashcardResponses: {
                include: { flashcard: true },
              },
            },
          },
        },
      });

      if (!session) {
        throw new Error('Sessão não encontrada');
      }

      const slideStats: Record<string, any> = {};

      const participantsMap = new Map(session.participants.map(p => [p.id, p]));

      for (const slide of session.presentation.slides) {
        const submissions = session.participants.flatMap(p =>
          p.submissions.filter(s => s.slideId === slide.id)
        );

        const scaleResponses = session.participants.flatMap(p =>
          p.scaleResponse.filter(r => r.slideId === slide.id)
        );

        const rankingVotes = session.participants.flatMap(p =>
          p.rankingVote.filter(v => v.item?.slideId === slide.id)
        );

        const flashcardResponses = session.participants.flatMap(p =>
          p.flashcardResponses.filter(r => r.flashcard?.slideId === slide.id)
        );

        slideStats[slide.id] = {
          slideId: slide.id,
          slideType: slide.type,
          totalResponses: submissions.length + scaleResponses.length + rankingVotes.length + flashcardResponses.length,
          submissions: submissions.map(s => ({
            id: s.id, 
            text: s.text,
            participantId: s.participantId,
            participantName: participantsMap.get(s.participantId)?.isAnonymous 
              ? 'Anônimo' 
              : participantsMap.get(s.participantId)?.name,
            createdAt: s.createdAt,
            isAnswered: s.isAnswered,
            answeredAt: s.answeredAt,
            position: s.position,
          })),
          options: slide.options.map(opt => ({
            id: opt.id,
            text: opt.text,
            color: opt.color,
            isCorrect: opt.isCorrect,
            votes: submissions.filter(s => s.optionId === opt.id).length,
          })),
          rankings: slide.rankings.map(rank => ({
            id: rank.id,
            text: rank.text,
            totalVotes: rankingVotes.filter(v => v.itemId === rank.id).length,
            averagePosition: rankingVotes.filter(v => v.itemId === rank.id).reduce((sum, v) => sum + v.position, 0) / (rankingVotes.filter(v => v.itemId === rank.id).length || 1),
          })),
          flashcards: slide.flashcards.map(card => ({
            id: card.id,
            front: card.front,
            back: card.back,
            stats: {
              totalViews: flashcardResponses.filter(r => r.flashcardId === card.id).length,
              masteredCount: flashcardResponses.filter(r => r.flashcardId === card.id && r.comprehensionLevel === 'MASTERED').length,
              reviewBetterCount: flashcardResponses.filter(r => r.flashcardId === card.id && r.comprehensionLevel === 'REVIEW_BETTER').length,
              reviewCount: flashcardResponses.filter(r => r.flashcardId === card.id && r.comprehensionLevel === 'REVIEW').length,
            },
          })),
        };
      }

      return {
        session: {
          id: session.id,
          code: session.code,
          status: session.status,
          currentSlideId: session.currentSlideId,
          createdAt: session.createdAt,
          lastActivityAt: session.lastActivityAt,
        },
        slideStats,
        participants: session.participants.map(p => ({
          id: p.id,
          name: p.name,
          isAnonymous: p.isAnonymous,
          joinedAt: p.joinedAt,
          lastActive: p.lastActive,
          submissions: p.submissions,
          scaleResponse: p.scaleResponse,
        })),
        totalParticipants: session.participants.length,
      };
    } catch (error) {
      console.error('[API] Erro ao buscar dados completos da sessão:', error);
      if (error instanceof Error && error.message === 'Sessão não encontrada') {
        throw error;
      }
      throw new Error('Erro interno do servidor');
    }
  }

  async getSlideStats(sessionId: string, slideId: string) {
    try {
      const stats = await this.statsService.getSlideStats(sessionId, slideId);
      if (!stats || stats.slideType === "UNKNOWN") {
        throw new Error("Estatísticas do slide não encontradas");
      }
      return stats;
    } catch (error) {
      throw error;
    }
  }
}