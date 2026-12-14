import {
  PrismaClient,
  SessionStatus,
  Prisma,
} from "@prisma/client";
import type { Session } from "@prisma/client";

interface SessionArchiveData {
  totalParticipants: number;
  totalResponses: number;
  slidesWithResponses: number;
  duration: number;
  completedSlides: string[];
  participantCount: number;
  responseSummary: Record<string, number>;
}

export class SessionManagementService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Cria uma nova sessão ativa, arquivando automaticamente a sessão anterior
   */
  async createSession(
    presentationId: string,
    userId?: string,
  ): Promise<Session> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Verificar se existem sessões ativas para esta apresentação
      const activeSessions = await tx.session.findMany({
        where: {
          presentationId,
          status: SessionStatus.ACTIVE,
        },
        select: {
          id: true,
        },
      });

      // 2. Se existir, arquivar automaticamente todas as sessões ativas
      for (const activeSession of activeSessions) {
        await this.archiveSession(activeSession.id, tx);
      }

      // 3. Gerar código único
      const code = await this.generateUniqueSessionCode(tx);

      // 4. Criar nova sessão
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 2); // 2 dias de validade

      const newSession = await tx.session.create({
        data: {
          code,
          presentationId,
          status: SessionStatus.ACTIVE,
          lastActivityAt: new Date(),
          expiresAt,
        },
        include: {
          presentation: true,
        },
      });

      return newSession;
    });
  }

  /**
   * Arquivar uma sessão com todos os seus dados
   */
  async archiveSession(
    sessionId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Session> {
    const prisma = tx || this.prisma;

    // Coletar estatísticas para o metadata
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        participants: {
          include: {
            submissions: true,
            votes: true,
            scaleResponse: true,
            rankingVote: true,
            flashcardResponses: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error("Sessão não encontrada");
    }

    // Calcular métricas para arquivamento
    const totalParticipants = session.participants.length;
    const totalResponses = session.participants.reduce((acc, p) => {
      return (
        acc +
        p.submissions.length +
        p.votes.length +
        p.scaleResponse.length +
        p.rankingVote.length +
        p.flashcardResponses.length
      );
    }, 0);

    const duration = session.endedAt
      ? Math.round(
          (session.endedAt.getTime() - session.createdAt.getTime()) /
            (1000 * 60),
        )
      : 0;

    const archiveData: SessionArchiveData = {
      totalParticipants,
      totalResponses,
      slidesWithResponses: 0,
      duration,
      completedSlides: [],
      participantCount: totalParticipants,
      responseSummary: {
        submissions: session.participants.reduce(
          (acc, p) => acc + p.submissions.length,
          0,
        ),
        votes: session.participants.reduce((acc, p) => acc + p.votes.length, 0),
        scale: session.participants.reduce(
          (acc, p) => acc + p.scaleResponse.length,
          0,
        ),
        ranking: session.participants.reduce(
          (acc, p) => acc + p.rankingVote.length,
          0,
        ),
        flashcard: session.participants.reduce(
          (acc, p) => acc + p.flashcardResponses.length,
          0,
        ),
      },
    };

    // Atualizar status para ARCHIVED
    const archivedSession = await prisma.session.update({
      where: { id: sessionId },
      data: {
        status: SessionStatus.ARCHIVED,
        endedAt: new Date(),
        archivedAt: new Date(),
        metadata: archiveData as unknown as Prisma.InputJsonValue,
      },
    });

    return archivedSession;
  }

  /**
   * Encerrar sessão pelo professor
   */
  async closeSession(sessionId: string): Promise<Session> {
    return this.prisma.$transaction(async (tx) => {
      // Verificar se a sessão tem dados
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: {
          participants: {
            include: {
              submissions: true,
              votes: true,
              scaleResponse: true,
              rankingVote: true,
              flashcardResponses: true,
            },
          },
        },
      });

      if (!session) {
        throw new Error("Sessão não encontrada");
      }

      const hasData = session.participants.some(
        (p) =>
          p.submissions.length > 0 ||
          p.votes.length > 0 ||
          p.scaleResponse.length > 0 ||
          p.rankingVote.length > 0 ||
          p.flashcardResponses.length > 0,
      );

      const status = hasData ? SessionStatus.CLOSED : SessionStatus.EXPIRED;

      const closedSession = await tx.session.update({
        where: { id: sessionId },
        data: {
          status,
          endedAt: new Date(),
          lastActivityAt: new Date(),
          ...(hasData ? {} : { participants: { deleteMany: {} } }),
        },
      });

      return closedSession;
    });
  }

  /**
   * Job para expirar sessões inativas sem dados (executar a cada 2 dias)
   */
  async expireInactiveSessions(): Promise<number> {
    const expirationThreshold = new Date();
    expirationThreshold.setDate(expirationThreshold.getDate() - 2);

    const sessionsToExpire = await this.prisma.session.findMany({
      where: {
        status: SessionStatus.ACTIVE,
        lastActivityAt: {
          lt: expirationThreshold,
        },
        participants: {
          none: {},
        },
      },
      include: {
        participants: true,
      },
    });

    let expiredCount = 0;

    for (const session of sessionsToExpire) {
      await this.prisma.$transaction(async (tx) => {
        const currentSession = await tx.session.findUnique({
          where: { id: session.id },
          include: { participants: true },
        });

        if (currentSession && currentSession.participants.length === 0) {
          await tx.session.update({
            where: { id: session.id },
            data: {
              status: SessionStatus.EXPIRED,
              endedAt: new Date(),
            },
          });
          expiredCount++;
        }
      });
    }

    return expiredCount;
  }

  /**
   * Recuperar sessões arquivadas para visualização
   */
  async getArchivedSessions(
    presentationId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    const [sessions, total] = await Promise.all([
      this.prisma.session.findMany({
        where: {
          presentationId,
          status: {
            in: [SessionStatus.ARCHIVED, SessionStatus.CLOSED],
          },
        },
        orderBy: { endedAt: "desc" },
        skip,
        take: limit,
        include: {
          presentation: {
            include: {
              slides: {
                where: { deletedAt: null },
                select: { id: true, type: true, question: true }
              }
            }
          },
          participants: {
            select: {
              id: true,
              name: true,
              joinedAt: true,
              lastActive: true,
              _count: {
                select: {
                  submissions: true,
                  votes: true,
                  scaleResponse: true,
                  rankingVote: true,
                  flashcardResponses: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.session.count({
        where: {
          presentationId,
          status: {
            in: [SessionStatus.ARCHIVED, SessionStatus.CLOSED],
          },
        },
      }),
    ]);

    return {
      sessions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Restaurar uma sessão arquivada
   */
  async restoreArchivedSession(archivedSessionId: string): Promise<Session> {
    const archivedSession = await this.prisma.session.findUnique({
      where: { id: archivedSessionId },
    });

    if (!archivedSession) {
      throw new Error("Sessão arquivada não encontrada");
    }

    return this.createSession(archivedSession.presentationId);
  }

  /**
   * Deletar permanentemente uma sessão (apenas se não tiver dados)
   */
  async permanentlyDeleteSession(sessionId: string): Promise<void> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        participants: {
          include: {
            submissions: true,
            votes: true,
            scaleResponse: true,
            rankingVote: true,
            flashcardResponses: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error("Sessão não encontrada");
    }

    const hasData = session.participants.some(
      (p) =>
        p.submissions.length > 0 ||
        p.votes.length > 0 ||
        p.scaleResponse.length > 0 ||
        p.rankingVote.length > 0 ||
        p.flashcardResponses.length > 0,
    );

    if (hasData) {
      await this.archiveSession(sessionId);
      throw new Error(
        "Sessão com dados não pode ser deletada. Ela foi arquivada automaticamente.",
      );
    }

    await this.prisma.session.delete({
      where: { id: sessionId },
    });

  }

  /**
   * Atualizar última atividade da sessão
   */
  async updateSessionActivity(sessionId: string): Promise<void> {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { lastActivityAt: new Date() },
    });
  }

  // Métodos auxiliares privados

  private async generateUniqueSessionCode(tx: any): Promise<string> {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code: string;
    let exists: boolean;

    do {
      code = "";
      for (let i = 0; i < 6; i++) {
        code += characters.charAt(
          Math.floor(Math.random() * characters.length),
        );
      }
      exists = await tx.session.findUnique({ where: { code } });
    } while (exists);

    return code;
  }
}
