import { Prisma, PrismaClient } from "@prisma/client";

interface RawFlashcardResponse {
  id: string;
  flashcardId: string;
  participantId: string;
  comprehensionLevel: string;
  responseTime: number | null;
  createdAt: Date;
  version: number;
  previousResponseId: string | null;
}

export class FlashcardService {
  constructor(private prisma: PrismaClient) {}

  async submitResponse(data: {
    flashcardId: string;
    participantId: string;
    comprehensionLevel: "REVIEW" | "REVIEW_BETTER" | "MASTERED";
    responseTime?: number;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const lastResponse = await tx.flashcardResponse.findFirst({
        where: {
          flashcardId: data.flashcardId,
          participantId: data.participantId,
        },
        orderBy: { createdAt: "desc" },
      });

      const newResponse = await tx.flashcardResponse.create({
        data: {
          flashcardId: data.flashcardId,
          participantId: data.participantId,
          comprehensionLevel: data.comprehensionLevel,
          responseTime: data.responseTime,
          version: lastResponse ? lastResponse.version + 1 : 1,
          previousResponseId: lastResponse?.id,
        },
      });

      const stats = await this.calculateFlashcardStats(data.flashcardId, tx);
      return { response: newResponse, stats };
    });
  }

  async calculateFlashcardStats(
    flashcardId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx || this.prisma;
    const allResponses = await prisma.flashcardResponse.findMany({
      where: { flashcardId },
      orderBy: { createdAt: "desc" },
    });

    const latestByParticipant = new Map<string, (typeof allResponses)[0]>();
    const participantData: Record<string, any> = {};

    for (const response of allResponses) {
      if (!latestByParticipant.has(response.participantId)) {
        latestByParticipant.set(response.participantId, response);
        participantData[response.participantId] = {
          comprehensionLevel: response.comprehensionLevel,
          responseTime: response.responseTime,
          lastViewed: response.createdAt.toISOString(),
          version: response.version,
        };
      }
    }

    const latestResponses = Array.from(latestByParticipant.values());
    const totalViews = latestResponses.length;
    const reviewCount = latestResponses.filter(
      (r) => r.comprehensionLevel === "REVIEW",
    ).length;
    const reviewBetterCount = latestResponses.filter(
      (r) => r.comprehensionLevel === "REVIEW_BETTER",
    ).length;
    const masteredCount = latestResponses.filter(
      (r) => r.comprehensionLevel === "MASTERED",
    ).length;

    const responsesWithTime = latestResponses.filter(
      (r) => r.responseTime != null,
    );
    const totalResponseTime = responsesWithTime.reduce(
      (sum, r) => sum + (r.responseTime || 0),
      0,
    );
    const averageResponseTime =
      responsesWithTime.length > 0
        ? Math.round(totalResponseTime / responsesWithTime.length)
        : null;

    const lastComprehensionLevel =
      allResponses.length > 0
        ? (allResponses[0]?.comprehensionLevel ?? null)
        : null;

    const stats = await prisma.flashcardStats.upsert({
      where: { flashcardId },
      update: {
        totalViews,
        reviewCount,
        reviewBetterCount,
        masteredCount,
        lastViewed: allResponses.length > 0 ? new Date() : undefined,
        lastComprehensionLevel,
        averageResponseTime,
      },
      create: {
        flashcardId,
        totalViews,
        reviewCount,
        reviewBetterCount,
        masteredCount,
        lastViewed: allResponses.length > 0 ? new Date() : null,
        lastComprehensionLevel,
        averageResponseTime,
      },
    });

    return {
      stats,
      latestResponses,
      totalViews,
      allResponsesCount: allResponses.length,
      participantData,
    };
  }

  async getSlideAggregatedStats(slideId: string, sessionId?: string) {
    const flashcards = await this.prisma.flashcard.findMany({
      where: { slideId, deletedAt: null },
    });

    if (flashcards.length === 0) {
      return {
        slideId,
        slideType: "FLASHCARD",
        totalCards: 0,
        cardsWithStats: 0,
        totalViews: 0,
        totalReview: 0,
        totalReviewBetter: 0,
        totalMastered: 0,
        overallAccuracy: 0,
        flashcards: [],
        participants: [],
        participantStats: {},
      };
    }

    const allFlashcardIds = flashcards.map((f) => f.id);

    const allResponses = await this.prisma.flashcardResponse.findMany({
      where: {
        flashcardId: { in: allFlashcardIds },
      },
      select: {
        id: true,
        flashcardId: true,
        participantId: true,
        comprehensionLevel: true,
        responseTime: true,
        createdAt: true,
        version: true,
        previousResponseId: true,
        participant: {
          select: {
            id: true,
            name: true,
            isAnonymous: true,
            sessionId: true,
          },
        },
        flashcard: {
          select: {
            id: true,
            front: true,
            back: true,
            position: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    let filteredResponses = allResponses;
    if (sessionId) {
      filteredResponses = allResponses.filter(
        (r) => r.participant?.sessionId === sessionId,
      );
    }

    const latestByParticipantAndCard = new Map<
      string,
      (typeof filteredResponses)[0]
    >();

    for (const response of filteredResponses) {
      const key = `${response.participantId}:${response.flashcardId}`;
      if (!latestByParticipantAndCard.has(key)) {
        latestByParticipantAndCard.set(key, response);
      }
    }

    const latestResponses = Array.from(latestByParticipantAndCard.values());

    const participantsMap = new Map();
    const participantStats: Record<string, any> = {};

    for (const response of latestResponses) {
      const pid = response.participantId;
      if (!participantsMap.has(pid)) {
        participantsMap.set(pid, {
          id: pid,
          name: response.participant?.isAnonymous
            ? `Anônimo ${pid.substring(0, 4)}`
            : response.participant?.name ||
              `Participante ${pid.substring(0, 4)}`,
          isAnonymous: response.participant?.isAnonymous || false,
        });
      }

      if (!participantStats[pid]) {
        participantStats[pid] = {
          participantId: pid,
          name: participantsMap.get(pid).name,
          isAnonymous: participantsMap.get(pid).isAnonymous,
          totalCards: 0,
          masteredCards: 0,
          inProgressCards: 0,
          reviewCards: 0,
          cards: {},
        };
      }

      participantStats[pid].totalCards++;
      participantStats[pid].cards[response.flashcardId] = {
        comprehensionLevel: response.comprehensionLevel,
        responseTime: response.responseTime,
        lastViewed: response.createdAt.toISOString(),
      };

      switch (response.comprehensionLevel) {
        case "MASTERED":
          participantStats[pid].masteredCards++;
          break;
        case "REVIEW_BETTER":
          participantStats[pid].inProgressCards++;
          break;
        case "REVIEW":
          participantStats[pid].reviewCards++;
          break;
      }
    }

    const flashcardsWithStats = flashcards.map((flashcard) => {
      const cardResponses = latestResponses.filter(
        (r) => r.flashcardId === flashcard.id,
      );

      const totalViews = cardResponses.length;
      const reviewCount = cardResponses.filter(
        (r) => r.comprehensionLevel === "REVIEW",
      ).length;
      const reviewBetterCount = cardResponses.filter(
        (r) => r.comprehensionLevel === "REVIEW_BETTER",
      ).length;
      const masteredCount = cardResponses.filter(
        (r) => r.comprehensionLevel === "MASTERED",
      ).length;

      const accuracy =
        totalViews > 0 ? Math.round((masteredCount / totalViews) * 100) : 0;

      const participantDataForCard: Record<string, any> = {};
      for (const response of cardResponses) {
        participantDataForCard[response.participantId] = {
          comprehensionLevel: response.comprehensionLevel,
          responseTime: response.responseTime,
          lastViewed: response.createdAt.toISOString(),
          version: response.version,
          participantName: participantsMap.get(response.participantId)?.name,
        };
      }

      return {
        id: flashcard.id,
        flashcardId: flashcard.id,
        front: flashcard.front,
        back: flashcard.back,
        position: flashcard.position,
        stats: {
          totalViews,
          reviewCount,
          reviewBetterCount,
          masteredCount,
          accuracy,
          lastViewed: cardResponses[0]?.createdAt?.toISOString() || null,
          lastComprehensionLevel: cardResponses[0]?.comprehensionLevel || null,
          averageResponseTime: null,
          participantData: participantDataForCard,
        },
      };
    });

    const participantsList = Array.from(participantsMap.values());

    const totalViews = latestResponses.length;
    const totalReview = latestResponses.filter(
      (r) => r.comprehensionLevel === "REVIEW",
    ).length;
    const totalReviewBetter = latestResponses.filter(
      (r) => r.comprehensionLevel === "REVIEW_BETTER",
    ).length;
    const totalMastered = latestResponses.filter(
      (r) => r.comprehensionLevel === "MASTERED",
    ).length;

    const cardsWithStats = flashcardsWithStats.filter(
      (c) => c.stats.totalViews > 0,
    ).length;

    return {
      slideId,
      slideType: "FLASHCARD",
      totalCards: flashcards.length,
      cardsWithStats,
      totalViews,
      totalReview,
      totalReviewBetter,
      totalMastered,
      overallAccuracy:
        totalViews > 0 ? Math.round((totalMastered / totalViews) * 100) : 0,
      lastUpdate: new Date().toISOString(),
      flashcards: flashcardsWithStats,
      participants: participantsList,
      participantStats: Object.values(participantStats),
    };
  }

  async getFlashcardResponses(slideId: string, sessionId?: string) {
    const flashcards = await this.prisma.flashcard.findMany({
      where: { slideId, deletedAt: null },
      select: { id: true },
    });
  
    const flashcardIds = flashcards.map(f => f.id);
  
    if (flashcardIds.length === 0) {
      return {
        slideId,
        totalResponses: 0,
        uniqueParticipants: 0,
        responses: [],
        participantStats: [],
      };
    }
  
    const responses = await this.prisma.flashcardResponse.findMany({
      where: {
        flashcardId: { in: flashcardIds },
      },
      select: {
        id: true,
        flashcardId: true,
        participantId: true,
        comprehensionLevel: true,
        responseTime: true,
        createdAt: true,
        version: true,
        participant: {
          select: {
            id: true,
            name: true,
            isAnonymous: true,
            sessionId: true,
          },
        },
        flashcard: {
          select: {
            id: true,
            front: true,
            back: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  
    let filteredResponses = responses;
    if (sessionId) {
      filteredResponses = responses.filter(
        (r) => r.participant?.sessionId === sessionId
      );
    }
  
    const latestByKey = new Map<string, typeof filteredResponses[0]>();
    
    for (const response of filteredResponses) {
      const key = `${response.participantId}:${response.flashcardId}`;
      if (!latestByKey.has(key)) {
        latestByKey.set(key, response);
      }
    }
  
    const latestResponses = Array.from(latestByKey.values());
  
    const participantStatsMap = new Map<string, any>();
    
    for (const response of latestResponses) {
      const pid = response.participantId;
      
      if (!participantStatsMap.has(pid)) {
        participantStatsMap.set(pid, {
          participantId: pid,
          name: response.participant?.isAnonymous
            ? `Anônimo ${pid.substring(0, 4)}`
            : response.participant?.name || `Participante ${pid.substring(0, 4)}`,
          isAnonymous: response.participant?.isAnonymous || false,
          totalCards: 0,
          masteredCards: 0,
          inProgressCards: 0,
          reviewCards: 0,
          cards: {},
        });
      }
      
      const stats = participantStatsMap.get(pid);
      stats.totalCards++;
      stats.cards[response.flashcardId] = {
        comprehensionLevel: response.comprehensionLevel,
        responseTime: response.responseTime,
        lastViewed: response.createdAt,
      };
      
      switch (response.comprehensionLevel) {
        case "MASTERED":
          stats.masteredCards++;
          break;
        case "REVIEW_BETTER":
          stats.inProgressCards++;
          break;
        case "REVIEW":
          stats.reviewCards++;
          break;
      }
    }
  
    // Formatar respostas para o frontend
    const formattedResponses = latestResponses.map((response) => ({
      id: response.id,
      participantId: response.participantId,
      participantName: response.participant?.isAnonymous
        ? `Anônimo ${response.participantId.substring(0, 4)}`
        : response.participant?.name || "Participante",
      cardId: response.flashcardId,
      comprehensionLevel: response.comprehensionLevel,
      responseTime: response.responseTime,
      createdAt: response.createdAt,
      type: "FLASHCARD",
    }));
  
    return {
      slideId,
      totalResponses: latestResponses.length,
      uniqueParticipants: participantStatsMap.size,
      responses: formattedResponses,
      participantStats: Array.from(participantStatsMap.values()),
    };
  }

  async registerView(flashcardId: string, participantId: string) {
    const existingResponse = await this.prisma.flashcardResponse.findFirst({
      where: { flashcardId, participantId },
    });
    return { isNewView: !existingResponse };
  }
}