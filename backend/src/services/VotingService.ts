import { PrismaClient } from "@prisma/client";
import type {
  RankingVoteInput,
  ScaleResponseInput,
  SubmissionInput,
  VoteInput,
} from "../utils/validations.js";

export class VotingService {
  constructor(private prisma: PrismaClient) {}

  async submitVote(slideId: string, participantId: string, data: VoteInput) {
    return this.prisma.$transaction(async (tx) => {
      await tx.vote.deleteMany({
        where: {
          slideId,
          participantId,
        },
      });

      const vote = await tx.vote.create({
        data: {
          slideId,
          participantId,
          optionIds: data.optionIds,
        },
      });

      for (const optionId of data.optionIds) {
        await tx.submission.create({
          data: {
            slideId,
            participantId,
            optionId,
          },
        });
      }

      return vote;
    });
  }

  async submitOpenEnded(
    slideId: string,
    participantId: string,
    data: SubmissionInput,
  ) {
    return this.prisma.submission.create({
      data: {
        slideId,
        participantId,
        text: data.text,
      },
    });
  }

  async submitScaleResponse(
    slideId: string,
    participantId: string,
    data: ScaleResponseInput,
  ) {
    return this.prisma.scaleResponse.upsert({
      where: {
        slideId_participantId_optionId: {
          slideId,
          participantId,
          optionId: data.optionId,
        },
      },
      update: {
        value: data.value,
      },
      create: {
        slideId,
        participantId,
        optionId: data.optionId,
        value: data.value,
      },
    });
  }

  async submitRankingVote(
    slideId: string,
    participantId: string,
    data: RankingVoteInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Remover votos anteriores do participante para este slide
      const deleteResult = await tx.rankingVote.deleteMany({
        where: {
          participantId,
          item: {
            slideId,
          },
        },
      });

      // Criar novos votos
      const createdVotes = [];
      for (const ranking of data.rankings) {
        // Verificar se o item existe
        const item = await tx.rankingItem.findUnique({
          where: { id: ranking.itemId },
        });

        if (!item) {
          throw new Error(`Item de ranking não encontrado: ${ranking.itemId}`);
        }

        const vote = await tx.rankingVote.create({
          data: {
            itemId: ranking.itemId,
            participantId,
            position: ranking.position,
          },
          include: {
            item: true,
          },
        });

        createdVotes.push(vote);
      }

      // Atualizar posições médias dos itens (para cache)
      const items = await tx.rankingItem.findMany({
        where: { slideId },
        include: {
          votes: true,
        },
      });

      for (const item of items) {
        if (item.votes.length > 0) {
          const averagePosition =
            item.votes.reduce((sum, vote) => sum + vote.position, 0) /
            item.votes.length;

          await tx.rankingItem.update({
            where: { id: item.id },
            data: { position: averagePosition },
          });
        }
      }

      return createdVotes;
    });
  }

  async getSlideResults(slideId: string) {
    const slide = await this.prisma.slide.findUnique({
      where: { id: slideId, deletedAt: null },
      include: {
        options: {
          where: { deletedAt: null },
          include: {
            submissions: true,
          },
        },
        submissions: {
          include: {
            participant: {
              select: {
                id: true,
                name: true,
                isAnonymous: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        responses: {
          include: {
            option: true,
            participant: {
              select: {
                id: true,
                name: true,
                isAnonymous: true,
              },
            },
          },
        },
        rankings: {
          where: { deletedAt: null },
          include: {
            votes: {
              include: {
                participant: {
                  select: {
                    id: true,
                    name: true,
                    isAnonymous: true,
                  },
                },
              },
            },
          },
        },
        flashcards: {
          where: { deletedAt: null },
          include: {
            stats: true,
          },
        },
      },
    });

    if (!slide) {
      throw new Error("Slide not found");
    }

    switch (slide.type) {
      case "MULTIPLE_CHOICE":
      case "QUIZ":
        return this.getMultipleChoiceResults(slide);

      case "WORD_CLOUD":
        return this.getWordCloudResults(slide);

      case "OPEN_ENDED":
        return this.getOpenEndedResults(slide);

      case "SCALE":
        return this.getScaleResults(slide);

      case "RANKING":
        return this.getRankingResults(slide);

      case "FLASHCARD":
        return this.getFlashcardResults(slide);

      default:
        return {
          type: slide.type,
          question: slide.question,
          settings: slide.settings,
          message: "Tipo de slide não suportado para resultados",
        };
    }
  }

  private getMultipleChoiceResults(slide: any) {
    const optionVotes: Record<string, number> = {};
    const participantVotes = new Set<string>();

    slide.submissions.forEach((sub: any) => {
      if (sub.optionId) {
        optionVotes[sub.optionId] = (optionVotes[sub.optionId] || 0) + 1;
        participantVotes.add(sub.participantId);
      }
    });

    const totalVotes = slide.submissions.length;
    const uniqueParticipants = participantVotes.size;

    return {
      type: slide.type,
      question: slide.question,
      settings: slide.settings,
      options: slide.options.map((option: any) => ({
        id: option.id,
        text: option.text,
        votes: optionVotes[option.id] || 0,
        color: option.color,
        isCorrect: option.isCorrect,
        percentage:
          totalVotes > 0
            ? Math.round(((optionVotes[option.id] || 0) / totalVotes) * 100)
            : 0,
      })),
      totalVotes,
      uniqueParticipants,
      submissions: slide.submissions.map((sub: any) => ({
        id: sub.id,
        participant: {
          id: sub.participant.id,
          name: sub.participant.isAnonymous ? "Anônimo" : sub.participant.name,
          isAnonymous: sub.participant.isAnonymous,
        },
        optionId: sub.optionId,
        createdAt: sub.createdAt,
      })),
    };
  }

  private getWordCloudResults(slide: any) {
    const wordMap = new Map<
      string,
      {
        text: string;
        count: number;
        participants: Set<string>;
        firstSubmitted: Date;
        lastSubmitted: Date;
      }
    >();

    const textSubmissions = slide.submissions.filter((sub: any) => sub.text);
    const participantSet = new Set<string>();

    textSubmissions.forEach((sub: any) => {
      if (!sub.text) return;

      const normalizedText = sub.text.trim().toLowerCase();
      participantSet.add(sub.participantId);

      if (wordMap.has(normalizedText)) {
        const existing = wordMap.get(normalizedText)!;
        existing.count += 1;
        existing.participants.add(sub.participantId);
        existing.lastSubmitted = sub.createdAt;
      } else {
        wordMap.set(normalizedText, {
          text: sub.text.trim(),
          count: 1,
          participants: new Set([sub.participantId]),
          firstSubmitted: sub.createdAt,
          lastSubmitted: sub.createdAt,
        });
      }
    });

    const words = Array.from(wordMap.values())
      .map((word) => ({
        text: word.text,
        count: word.count,
        uniqueParticipants: word.participants.size,
        firstSubmitted: word.firstSubmitted,
        lastSubmitted: word.lastSubmitted,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      type: slide.type,
      question: slide.question,
      settings: slide.settings,
      words,
      totalSubmissions: textSubmissions.length,
      uniqueWords: words.length,
      totalParticipants: participantSet.size,
      submissions: slide.submissions.map((sub: any) => ({
        id: sub.id,
        participant: {
          id: sub.participant.id,
          name: sub.participant.isAnonymous ? "Anônimo" : sub.participant.name,
          isAnonymous: sub.participant.isAnonymous,
        },
        text: sub.text,
        createdAt: sub.createdAt,
      })),
    };
  }

  private getOpenEndedResults(slide: any) {
    const textSubmissions = slide.submissions.filter((sub: any) => sub.text);
    const participantSet = new Set(
      textSubmissions.map((sub: any) => sub.participantId),
    );

    return {
      type: slide.type,
      question: slide.question,
      settings: slide.settings,
      submissions: textSubmissions.map((sub: any) => ({
        id: sub.id,
        participant: {
          id: sub.participant.id,
          name: sub.participant.isAnonymous ? "Anônimo" : sub.participant.name,
          isAnonymous: sub.participant.isAnonymous,
        },
        text: sub.text,
        createdAt: sub.createdAt,
      })),
      totalSubmissions: textSubmissions.length,
      totalParticipants: participantSet.size,
    };
  }

  private getScaleResults(slide: any) {
    const optionStats: Record<
      string,
      {
        sum: number;
        count: number;
        average: number;
        values: number[];
        participants: Set<string>;
      }
    > = {};

    const participantSet = new Set<string>();

    slide.responses.forEach((res: any) => {
      if (!res.optionId) return;

      participantSet.add(res.participantId);

      if (!optionStats[res.optionId]) {
        optionStats[res.optionId] = {
          sum: 0,
          count: 0,
          average: 0,
          values: [],
          participants: new Set(),
        };
      }

      const stats = optionStats[res.optionId];
      if (stats) {
        stats.sum += res.value;
        stats.count += 1;
        stats.values.push(res.value);
        stats.participants.add(res.participantId);
        stats.average = stats.sum / stats.count;
      }
    });

    return {
      type: slide.type,
      question: slide.question,
      settings: slide.settings,
      options: slide.options.map((opt: any) => ({
        id: opt.id,
        text: opt.text,
        color: opt.color,
        ...(optionStats[opt.id] || {
          sum: 0,
          count: 0,
          average: 0,
          values: [],
          participants: new Set(),
          uniqueParticipants: 0,
        }),
        uniqueParticipants: optionStats[opt.id]?.participants.size || 0,
      })),
      responses: slide.responses.map((res: any) => ({
        id: res.id,
        participant: {
          id: res.participant.id,
          name: res.participant.isAnonymous ? "Anônimo" : res.participant.name,
          isAnonymous: res.participant.isAnonymous,
        },
        option: res.option
          ? {
              id: res.option.id,
              text: res.option.text,
              color: res.option.color,
            }
          : null,
        value: res.value,
        createdAt: res.createdAt,
      })),
      totalResponses: slide.responses.length,
      totalParticipants: participantSet.size,
    };
  }

  private getRankingResults(slide: any) {
    const itemStats: Record<
      string,
      {
        totalVotes: number;
        sumPositions: number;
        averagePosition: number;
        positions: number[];
        participants: Set<string>;
      }
    > = {};

    const participantSet = new Set<string>();

    slide.rankings.forEach((item: any) => {
      item.votes.forEach((vote: any) => {
        participantSet.add(vote.participantId);

        if (!itemStats[item.id]) {
          itemStats[item.id] = {
            totalVotes: 0,
            sumPositions: 0,
            averagePosition: 0,
            positions: [],
            participants: new Set(),
          };
        }

        const stats = itemStats[item.id];

        if (stats) {
          stats.totalVotes += 1;
          stats.sumPositions += vote.position;
          stats.positions.push(vote.position);
          stats.participants.add(vote.participantId);
          stats.averagePosition = stats.sumPositions / stats.totalVotes;
        }
      });
    });

    // Calcular score para cada item (menor score = melhor posição)
    const itemsWithScore = slide.rankings.map((item: any) => {
      const stats = itemStats[item.id] || {
        totalVotes: 0,
        sumPositions: 0,
        averagePosition: 0,
        positions: [],
        participants: new Set(),
      };

      let score = stats.averagePosition;

      // Ajustar score baseado na frequência de votos
      const frequencyRatio = stats.totalVotes / (participantSet.size || 1);

      // Penalizar itens com poucos votos
      if (frequencyRatio < 0.3) {
        score += (0.3 - frequencyRatio) * 5;
      }

      return {
        id: item.id,
        text: item.text,
        averagePosition: stats.averagePosition,
        totalVotes: stats.totalVotes,
        score,
        positions: stats.positions,
        uniqueParticipants: stats.participants.size,
      };
    });

    // Ordenar por score
    const sortedItems = itemsWithScore.sort(
      (a: { score: number }, b: { score: number }) => a.score - b.score,
    );

    const votesByParticipant = new Map<string, any>();
    slide.rankings.forEach((item: any) => {
      item.votes.forEach((vote: any) => {
        const participantId = vote.participant.id;
        if (!votesByParticipant.has(participantId)) {
          votesByParticipant.set(participantId, {
            participant: {
              id: vote.participant.id,
              name: vote.participant.isAnonymous
                ? "Anônimo"
                : vote.participant.name,
              isAnonymous: vote.participant.isAnonymous,
            },
            rankings: [],
            createdAt: vote.createdAt,
          });
        }

        votesByParticipant.get(participantId).rankings.push({
          itemId: item.id,
          itemText: item.text,
          position: vote.position,
        });
      });
    });

    return {
      type: slide.type,
      question: slide.question,
      settings: slide.settings,
      items: sortedItems,
      totalVotes: Object.values(itemStats).reduce(
        (sum: number, stat: any) => sum + stat.totalVotes,
        0,
      ),
      totalParticipants: participantSet.size,
      participantRankings: Array.from(votesByParticipant.values()),
    };
  }

  private getFlashcardResults(slide: any) {
    const totalStats = slide.flashcards.reduce(
      (acc: any, card: any) => {
        if (card.stats) {
          acc.totalViews += card.stats.totalViews;
          acc.reviewCount += card.stats.reviewCount || 0;
          acc.reviewBetterCount += card.stats.reviewBetterCount || 0;
          acc.masteredCount += card.stats.masteredCount || 0;
        }
        return acc;
      },
      {
        totalViews: 0,
        reviewCount: 0,
        reviewBetterCount: 0,
        masteredCount: 0,
      },
    );

    const flashcardsWithStats = slide.flashcards.map((card: any) => ({
      id: card.id,
      front: card.front,
      back: card.back,
      position: card.position,
      stats: card.stats
        ? {
            totalViews: card.stats.totalViews,
            reviewCount: card.stats.reviewCount || 0,
            reviewBetterCount: card.stats.reviewBetterCount || 0,
            masteredCount: card.stats.masteredCount || 0,
            lastViewed: card.stats.lastViewed,
            accuracy:
              card.stats.totalViews > 0
                ? Math.round(
                    ((card.stats.masteredCount || 0) / card.stats.totalViews) * 100,
                  )
                : 0,
          }
        : {
            totalViews: 0,
            reviewCount: 0,
            reviewBetterCount: 0,
            masteredCount: 0,
            accuracy: 0,
          },
    }));

    return {
      type: slide.type,
      question: slide.question,
      settings: slide.settings,
      flashcards: flashcardsWithStats,
      totalStats: {
        ...totalStats,
        accuracy:
          totalStats.totalViews > 0
            ? Math.round(
                (totalStats.masteredCount / totalStats.totalViews) * 100,
              )
            : 0,
        cardsStudied: slide.flashcards.filter(
          (c: any) => c.stats?.totalViews > 0,
        ).length,
        totalCards: slide.flashcards.length,
      },
    };
  }

  async submitFlashcardResponse(
    slideId: string,
    participantId: string,
    data: { cardId: string; comprehensionLevel: "REVIEW" | "REVIEW_BETTER" | "MASTERED"; responseTime?: number },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Buscar estatísticas atuais
      const existingStats = await tx.flashcardStats.findUnique({
        where: { flashcardId: data.cardId },
      });

      // Calcular novos valores
      const currentTotalViews = (existingStats?.totalViews || 0) + 1;

      let newReviewCount = existingStats?.reviewCount || 0;
      let newReviewBetterCount = existingStats?.reviewBetterCount || 0;
      let newMasteredCount = existingStats?.masteredCount || 0;

      // Incrementar contador apropriado baseado no nível de compreensão
      switch (data.comprehensionLevel) {
        case "REVIEW":
          newReviewCount += 1;
          break;
        case "REVIEW_BETTER":
          newReviewBetterCount += 1;
          break;
        case "MASTERED":
          newMasteredCount += 1;
          break;
      }

      // Calcular novo tempo médio de resposta
      let newAverageResponseTime = existingStats?.averageResponseTime;
      if (data.responseTime) {
        const currentAvg = existingStats?.averageResponseTime || 0;
        const currentCount = existingStats?.totalViews || 0;
        newAverageResponseTime = Math.round(
          (currentAvg * currentCount + data.responseTime) /
            (currentCount + 1),
        );
      }

      // Atualizar ou criar estatísticas do flashcard
      const flashcardStats = await tx.flashcardStats.upsert({
        where: { flashcardId: data.cardId },
        update: {
          totalViews: currentTotalViews,
          reviewCount: newReviewCount,
          reviewBetterCount: newReviewBetterCount,
          masteredCount: newMasteredCount,
          lastViewed: new Date(),
          lastComprehensionLevel: data.comprehensionLevel,
          ...(newAverageResponseTime !== undefined && {
            averageResponseTime: newAverageResponseTime,
          }),
        },
        create: {
          flashcardId: data.cardId,
          totalViews: 1,
          reviewCount: data.comprehensionLevel === "REVIEW" ? 1 : 0,
          reviewBetterCount: data.comprehensionLevel === "REVIEW_BETTER" ? 1 : 0,
          masteredCount: data.comprehensionLevel === "MASTERED" ? 1 : 0,
          lastViewed: new Date(),
          lastComprehensionLevel: data.comprehensionLevel,
          averageResponseTime: data.responseTime || 0,
        },
      });

      return flashcardStats;
    });
  }
}